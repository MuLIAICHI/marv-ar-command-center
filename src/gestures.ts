/**
 * MediaPipe Hand Tracking — real-time gesture detection.
 * Detects index finger position and pinch gestures for node interaction.
 */

import { FilesetResolver, HandLandmarker, HandLandmarkerResult } from "@mediapipe/tasks-vision";

// ── Types ──────────────────────────────────────────────────────────

export interface HandState {
    /** Normalized x (0…1, mirrored) */
    x: number;
    /** Normalized y (0…1) */
    y: number;
    /** Whether a pinch gesture is detected (thumb + index close) */
    isPinching: boolean;
    /** Confidence of hand detection */
    confidence: number;
}

export type GestureCallback = (hand: HandState | null) => void;

// ── State ──────────────────────────────────────────────────────────

let handLandmarker: HandLandmarker | null = null;
let animationFrameId: number | null = null;
let callback: GestureCallback | null = null;
let lastVideoTime = -1;

// ── Initialize ─────────────────────────────────────────────────────

export async function initGestureTracking(): Promise<void> {
    const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
    );

    handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
            modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "GPU",
        },
        numHands: 1,
        runningMode: "VIDEO",
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
    });

    console.log("🖐️ MediaPipe Hand Landmarker initialized");
}

// ── Start tracking ─────────────────────────────────────────────────

export function startGestureTracking(
    video: HTMLVideoElement,
    cb: GestureCallback
): void {
    callback = cb;

    function detect() {
        if (!handLandmarker || !video.videoWidth) {
            animationFrameId = requestAnimationFrame(detect);
            return;
        }

        const now = performance.now();

        // Only process if we have a new frame
        if (video.currentTime !== lastVideoTime) {
            lastVideoTime = video.currentTime;

            try {
                const result: HandLandmarkerResult = handLandmarker.detectForVideo(video, now);
                const handState = processResult(result);
                callback?.(handState);
            } catch (err) {
                // Skip frame on error
            }
        }

        animationFrameId = requestAnimationFrame(detect);
    }

    detect();
}

// ── Stop tracking ──────────────────────────────────────────────────

export function stopGestureTracking(): void {
    if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }
    callback = null;
}

// ── Process landmarks ──────────────────────────────────────────────

function processResult(result: HandLandmarkerResult): HandState | null {
    if (!result.landmarks || result.landmarks.length === 0) {
        return null;
    }

    const landmarks = result.landmarks[0];

    // Index finger tip (landmark 8)
    const indexTip = landmarks[8];

    // Thumb tip (landmark 4)
    const thumbTip = landmarks[4];

    // Mirror x because the webcam is mirrored
    const x = 1 - indexTip.x;
    const y = indexTip.y;

    // Calculate pinch: distance between thumb and index finger tips
    const dx = thumbTip.x - indexTip.x;
    const dy = thumbTip.y - indexTip.y;
    const dz = (thumbTip.z || 0) - (indexTip.z || 0);
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

    // Pinch threshold (normalized coordinates, so ~0.05 is close)
    const isPinching = distance < 0.06;

    const confidence = result.handednesses?.[0]?.[0]?.score || 0;

    return { x, y, isPinching, confidence };
}
