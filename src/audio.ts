/**
 * Audio module — microphone capture (PCM 16kHz) and
 * playback of Gemini audio responses via Web Audio API.
 */

let audioContext: AudioContext | null = null;
let micStream: MediaStream | null = null;
let micProcessor: ScriptProcessorNode | null = null;
let onAudioData: ((base64Pcm: string) => void) | null = null;

/**
 * Start capturing microphone audio as PCM 16-bit 16kHz mono.
 * Calls the provided callback with base64-encoded PCM chunks.
 */
export async function startMicrophone(
    callback: (base64Pcm: string) => void
): Promise<void> {
    onAudioData = callback;

    micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
            sampleRate: 16000,
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
        },
    });

    audioContext = new AudioContext({ sampleRate: 16000 });
    const source = audioContext.createMediaStreamSource(micStream);

    // ScriptProcessor for raw PCM access (deprecated but widely supported)
    micProcessor = audioContext.createScriptProcessor(4096, 1, 1);
    micProcessor.onaudioprocess = (event) => {
        if (!onAudioData) return;
        const input = event.inputBuffer.getChannelData(0);

        // Float32 → Int16 PCM
        const pcm16 = new Int16Array(input.length);
        for (let i = 0; i < input.length; i++) {
            const s = Math.max(-1, Math.min(1, input[i]));
            pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
        }

        // To base64
        const bytes = new Uint8Array(pcm16.buffer);
        let binary = "";
        for (let i = 0; i < bytes.length; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        onAudioData(btoa(binary));
    };

    source.connect(micProcessor);
    micProcessor.connect(audioContext.destination);
}

export function stopMicrophone(): void {
    if (micProcessor) {
        micProcessor.disconnect();
        micProcessor = null;
    }
    if (micStream) {
        micStream.getTracks().forEach((t) => t.stop());
        micStream = null;
    }
    if (audioContext) {
        audioContext.close();
        audioContext = null;
    }
    onAudioData = null;
}

/**
 * Play base64-encoded PCM audio (24kHz, 16-bit, mono) from Gemini.
 */
export async function playAudioChunk(base64Pcm: string): Promise<void> {
    const playbackCtx = new AudioContext({ sampleRate: 24000 });

    const binary = atob(base64Pcm);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }

    const pcm16 = new Int16Array(bytes.buffer);
    const float32 = new Float32Array(pcm16.length);
    for (let i = 0; i < pcm16.length; i++) {
        float32[i] = pcm16[i] / 0x8000;
    }

    const buffer = playbackCtx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = playbackCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(playbackCtx.destination);
    source.start();

    return new Promise((resolve) => {
        source.onended = () => {
            playbackCtx.close();
            resolve();
        };
    });
}

export function isMicActive(): boolean {
    return micStream !== null && micStream.active;
}
