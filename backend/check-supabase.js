// Run: node --env-file=.env backend/check-supabase.js
const { getSupabaseConfig } = require("./supabase");

async function main() {
    const { url, anonKey } = getSupabaseConfig();
    const headers = { apikey: anonKey };

    const auth = await fetch(`${url}/auth/v1/health`, { headers });
    console.log(auth.ok ? "Connected: login service is reachable." : `Not connected: status ${auth.status}. Check the URL and anon key.`);

    const table = await fetch(`${url}/rest/v1/applications?select=id&limit=1`, { headers });
    if (table.status === 404) console.log("applications table: MISSING (run the database migrations).");
    else console.log(`applications table: responded with status ${table.status}.`);
}

main().catch((error) => console.log("Not connected:", error.message));
