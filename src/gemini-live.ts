/**
 * Gemini Live API session — connects via WebSocket,
 * streams webcam frames + microphone audio, receives audio + text responses.
 */

import { GoogleGenAI, Modality } from "@google/genai";
import { playAudioChunk } from "./audio";

// ── Types ──────────────────────────────────────────────────────────

export interface GeminiLiveCallbacks {
    onConnected: () => void;
    onDisconnected: () => void;
    onTextResponse: (text: string) => void;
    onAudioResponse: (base64: string) => void;
    onError: (error: string) => void;
    onInterrupted: () => void;
}

interface LiveSession {
    send: (msg: any) => void;
    sendRealtimeInput: (input: any) => void;
    close: () => void;
}

// ── State ──────────────────────────────────────────────────────────

let session: LiveSession | null = null;
let callbacks: GeminiLiveCallbacks | null = null;
let audioQueue: string[] = [];
let isPlayingAudio = false;
let isConnecting = false;

// ── Connect ────────────────────────────────────────────────────────

export async function connectGeminiLive(
    apiKey: string,
    systemPrompt: string,
    cbs: GeminiLiveCallbacks
): Promise<void> {
    // Prevent reconnection loops
    if (isConnecting || session) {
        console.log("⚠️ Already connected or connecting, skipping");
        return;
    }
    isConnecting = true;
    callbacks = cbs;

    const ai = new GoogleGenAI({ apiKey });

    const model = "gemini-2.5-flash-native-audio-preview-12-2025";
    const config = {
        responseModalities: [Modality.AUDIO],
        systemInstruction: systemPrompt,
    };

    console.log("🔌 Connecting to Gemini Live with model:", model);

    try {
        session = await (ai.live as any).connect({
            model,
            config,
            callbacks: {
                onopen: () => {
                    console.log("🟢 Gemini Live connected");
                    isConnecting = false;
                    callbacks?.onConnected();
                },
                onmessage: (message: any) => {
                    handleMessage(message);
                },
                onerror: (e: any) => {
                    console.error("Gemini Live error:", e);
                    isConnecting = false;
                    callbacks?.onError(e?.message || String(e));
                },
                onclose: (e: any) => {
                    console.log("🔴 Gemini Live disconnected:", e?.reason || e?.code || "unknown");
                    session = null;
                    isConnecting = false;
                    callbacks?.onDisconnected();
                },
            },
        });
    } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error("Failed to connect:", msg);
        isConnecting = false;
        callbacks?.onError(msg);
    }
}

function handleMessage(message: any): void {
    if (!callbacks) return;

    // Handle interruption
    if (message?.serverContent?.interrupted) {
        audioQueue = [];
        isPlayingAudio = false;
        callbacks.onInterrupted();
        return;
    }

    const serverContent = message?.serverContent;
    if (!serverContent?.modelTurn?.parts) return;

    for (const part of serverContent.modelTurn.parts) {
        // Text response
        if (part.text) {
            callbacks.onTextResponse(part.text);
        }

        // Audio response
        if (part.inlineData?.data) {
            audioQueue.push(part.inlineData.data);
            callbacks.onAudioResponse(part.inlineData.data);
            drainAudioQueue();
        }
    }
}

async function drainAudioQueue(): Promise<void> {
    if (isPlayingAudio) return;
    isPlayingAudio = true;

    while (audioQueue.length > 0) {
        const chunk = audioQueue.shift()!;
        try {
            await playAudioChunk(chunk);
        } catch (err) {
            console.error("Audio playback error:", err);
        }
    }

    isPlayingAudio = false;
}

// ── Send data ──────────────────────────────────────────────────────

/**
 * Send a webcam frame (base64 JPEG) to Gemini.
 */
export function sendVideoFrame(base64Jpeg: string): void {
    if (!session) return;
    session.sendRealtimeInput({
        media: {
            data: base64Jpeg,
            mimeType: "image/jpeg",
        },
    });
}

/**
 * Send microphone audio (base64 PCM 16kHz) to Gemini.
 */
export function sendAudioChunk(base64Pcm: string): void {
    if (!session) return;
    session.sendRealtimeInput({
        audio: {
            data: base64Pcm,
            mimeType: "audio/pcm;rate=16000",
        },
    });
}

/**
 * Send a text message to Gemini.
 */
export function sendTextMessage(text: string): void {
    if (!session) return;
    session.send({
        clientContent: {
            turns: [{ role: "user", parts: [{ text }] }],
            turnComplete: true,
        },
    });
}

// ── Status ─────────────────────────────────────────────────────────

export function isConnected(): boolean {
    return session !== null;
}

export function disconnect(): void {
    if (session) {
        session.close();
        session = null;
    }
}
