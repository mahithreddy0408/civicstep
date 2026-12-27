const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

describe("root index.js Vercel Express entry", () => {
    it("imports backend/server and index.js without starting a listener and serves /api/health", async () => {
        const origListen = http.Server.prototype.listen;
        let autoListenCalls = 0;
        http.Server.prototype.listen = function spyListen(...args) {
            autoListenCalls += 1;
            return origListen.apply(this, args);
        };

        let backendApp;
        let rootApp;
        try {
            const backendPath = require.resolve("../server");
            const rootPath = require.resolve("../../index");
            delete require.cache[rootPath];
            delete require.cache[backendPath];

            backendApp = require("../server");
            rootApp = require("../../index");
        } finally {
            http.Server.prototype.listen = origListen;
        }

        assert.equal(autoListenCalls, 0, "requiring backend/server or index.js must not call listen()");
        assert.equal(typeof backendApp, "function");
        assert.equal(typeof rootApp, "function");
        assert.equal(typeof rootApp.use, "function");

        const server = http.createServer(rootApp);
        await new Promise((resolve, reject) => {
            server.once("error", reject);
            server.listen(0, "127.0.0.1", resolve);
        });

        try {
            const addr = server.address();
            const res = await fetch(`http://127.0.0.1:${addr.port}/api/health`);
            const body = await res.json();
            assert.equal(res.status, 200);
            assert.deepEqual(body, {
                status: "success",
                message: "CivicStep backend is running!",
            });
        } finally {
            await new Promise((resolve) => server.close(resolve));
        }
    });
});
