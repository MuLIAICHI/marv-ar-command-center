import "dotenv/config";
import express from "express";
import cors from "cors";
import { parseVault } from "./vault-parser.js";
import { getApiKeyForClient } from "./ephemeral-token.js";

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// ── Vault graph endpoint ───────────────────────────────────────────
app.get("/api/vault", (_req, res) => {
    const vaultPath = process.env.OBSIDIAN_VAULT_PATH;
    if (!vaultPath) {
        return res.status(500).json({ error: "OBSIDIAN_VAULT_PATH not set" });
    }

    try {
        const graph = parseVault(vaultPath);
        console.log(
            `📂 Vault parsed: ${graph.stats.totalFiles} files, ${graph.stats.totalTasks} tasks, ${graph.edges.length} links`
        );
        res.json(graph);
    } catch (err) {
        console.error("Vault parse error:", err);
        res.status(500).json({ error: "Failed to parse vault" });
    }
});

// ── Auth token endpoint (for Gemini Live API) ──────────────────────
app.get("/api/token", (_req, res) => {
    try {
        const apiKey = getApiKeyForClient();
        res.json({ apiKey });
    } catch (err) {
        console.error("Token error:", err);
        res.status(500).json({ error: "Failed to get API key" });
    }
});

// ── Start ──────────────────────────────────────────────────────────
app.listen(PORT, () => {
    console.log(`🚀 Command Center API running on http://localhost:${PORT}`);
    console.log(`   Vault: ${process.env.OBSIDIAN_VAULT_PATH || "NOT SET"}`);
});
