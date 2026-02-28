import { GoogleGenAI } from "@google/genai";

let ai: GoogleGenAI | null = null;

function getAI(): GoogleGenAI {
    if (!ai) {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) throw new Error("GEMINI_API_KEY not set");
        ai = new GoogleGenAI({ apiKey });
    }
    return ai;
}

/**
 * Generate a short-lived ephemeral token for client-to-server
 * Gemini Live API connections. The browser uses this to connect
 * directly to Gemini without exposing the API key.
 */
export async function generateEphemeralToken(): Promise<{
    token: string;
    expiresAt: string;
}> {
    const client = getAI();

    // Use the ephemeral token API
    const response = await (client as any).authTokens.create({
        config: {
            httpOptions: {},
        },
    });

    return {
        token: response.token || response.name || "",
        expiresAt: response.expireTime || new Date(Date.now() + 120_000).toISOString(),
    };
}

/**
 * Simple fallback: just return the API key for direct connection.
 * In production you'd use ephemeral tokens exclusively.
 */
export function getApiKeyForClient(): string {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY not set");
    return apiKey;
}
