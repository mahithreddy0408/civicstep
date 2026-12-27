// Sign up and log in through Supabase Auth, which stores accounts and hashes passwords.
const express = require("express");
const { getSupabaseConfig, SupabaseConfigError } = require("./supabase");

const router = express.Router();

const fail = (res, status, message) => res.status(status).json({ status: "error", message });

async function supabaseAuth(path, body) {
    const { url, anonKey } = getSupabaseConfig();
    const response = await fetch(`${url}/auth/v1/${path}`, {
        method: "POST",
        headers: { apikey: anonKey, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10_000)
    });
    const data = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, data };
}

// Shape expected by the frontend's AuthSession type
function toSession(data) {
    const { user } = data;
    const meta = user.user_metadata ?? {};
    return {
        user: {
            id: user.id,
            email: user.email,
            fullName: meta.full_name || user.email,
            phone: meta.phone,
            state: meta.state,
            preferredLocale: meta.preferred_locale || "en-IN",
            role: "citizen",
            createdAt: user.created_at
        },
        token: data.access_token,
        expiresAt: new Date(Date.now() + data.expires_in * 1000).toISOString(),
        mode: "remote"
    };
}

function handleError(res, error) {
    // 404 makes the frontend use its local demo login while Supabase is not set up
    if (error instanceof SupabaseConfigError) {
        return fail(res, 404, "Accounts are not configured on this server.");
    }
    console.error("Auth request failed:", error.name);
    return fail(res, 502, "Could not reach the account service.");
}

const text = (value, max = 200) => (typeof value === "string" ? value.trim().slice(0, max) : "");

router.post("/signup", async (req, res) => {
    const email = text(req.body?.email).toLowerCase();
    const fullName = text(req.body?.fullName);
    const password = req.body?.password;
    if (!fullName || !email.includes("@") || typeof password !== "string" || password.length < 6) {
        return fail(res, 400, "Enter your name, a valid email and a password of 6 or more characters.");
    }

    try {
        const result = await supabaseAuth("signup", {
            email,
            password,
            data: {
                full_name: fullName,
                phone: text(req.body.phone, 20) || undefined,
                state: text(req.body.state, 60) || undefined,
                preferred_locale: text(req.body.preferredLocale, 10) || "en-IN"
            }
        });
        if (!result.ok) {
            const message = result.data.msg || result.data.message || "Sign up failed.";
            return fail(res, result.status === 429 ? 429 : 400, message);
        }
        // Supabase returns no token when email confirmation is switched on
        if (!result.data.access_token) {
            return fail(res, 403, "Check your email to confirm your account, then log in.");
        }
        res.status(201).json(toSession(result.data));
    } catch (error) {
        handleError(res, error);
    }
});

router.post("/login", async (req, res) => {
    const email = text(req.body?.email).toLowerCase();
    const password = req.body?.password;
    if (!email || typeof password !== "string" || !password) {
        return fail(res, 400, "Please enter both email and password.");
    }

    try {
        const result = await supabaseAuth("token?grant_type=password", { email, password });
        if (!result.ok) {
            if (result.status === 429) return fail(res, 429, "Too many attempts. Try again later.");
            if (result.data.error_code === "email_not_confirmed") {
                return fail(res, 403, "Confirm your email first, then log in.");
            }
            return fail(res, 401, "Invalid email or password.");
        }
        res.json(toSession(result.data));
    } catch (error) {
        handleError(res, error);
    }
});

module.exports = router;
