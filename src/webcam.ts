/**
 * Webcam module — captures video from getUserMedia and
 * provides annotated frame snapshots as base64 JPEG for Gemini Live API.
 * 
 * Draws folder positions as colored circles with labels directly on the
 * canvas so Gemini can see where graph nodes are in the video.
 */

let videoEl: HTMLVideoElement | null = null;
let canvasEl: HTMLCanvasElement | null = null;
let stream: MediaStream | null = null;

// Folder overlay data — set by main.ts each frame
let folderOverlays: FolderOverlay[] = [];
let currentGestureLabel: string | null = null;

export interface FolderOverlay {
    name: string;
    /** Screen X position (pixels) */
    screenX: number;
    /** Screen Y position (pixels) */
    screenY: number;
    /** Radius in pixels */
    radius: number;
    /** CSS color string */
    color: string;
    /** Number of files in this folder */
    fileCount: number;
}

/**
 * Update the folder positions to draw on each frame.
 * Call this from main.ts whenever the graph updates.
 */
export function setFolderOverlays(overlays: FolderOverlay[]): void {
    folderOverlays = overlays;
}

/**
 * Set the current gesture label to show on the frame.
 * e.g. "Pointing at: Ayautomate" or null to clear.
 */
export function setGestureLabel(label: string | null): void {
    currentGestureLabel = label;
}

export async function startWebcam(): Promise<MediaStream> {
    videoEl = document.getElementById("webcam-video") as HTMLVideoElement;
    canvasEl = document.getElementById("webcam-canvas") as HTMLCanvasElement;

    stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: "user" },
        audio: false,
    });

    videoEl.srcObject = stream;
    await videoEl.play();

    return stream;
}

export function stopWebcam(): void {
    if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        stream = null;
    }
}

/**
 * Capture a composite frame: webcam video + annotated folder positions.
 * Draws colored circles with labels at folder positions so Gemini
 * can see exactly where each folder is on screen.
 */
export function captureFrame(): string | null {
    if (!videoEl || !canvasEl || !stream) return null;

    const cw = 640;
    const ch = 480;
    canvasEl.width = cw;
    canvasEl.height = ch;
    const ctx = canvasEl.getContext("2d");
    if (!ctx) return null;

    // 1. Draw the mirrored webcam video
    ctx.save();
    ctx.translate(cw, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(videoEl, 0, 0, cw, ch);
    ctx.restore();

    // 2. Draw folder annotations directly on the canvas
    const winW = window.innerWidth || 1;
    const winH = window.innerHeight || 1;
    const scaleX = cw / winW;
    const scaleY = ch / winH;

    for (const folder of folderOverlays) {
        // Convert screen position to canvas position (mirrored)
        const cx = cw - (folder.screenX * scaleX);  // Mirror X to match webcam
        const cy = folder.screenY * scaleY;
        const r = Math.max(15, folder.radius * scaleX);

        // Draw colored circle (semi-transparent)
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = folder.color + "40"; // ~25% opacity
        ctx.fill();
        ctx.strokeStyle = folder.color;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw label background
        const label = `📁 ${folder.name}`;
        ctx.font = "bold 13px Inter, sans-serif";
        const textWidth = ctx.measureText(label).width;
        const labelX = cx - textWidth / 2 - 6;
        const labelY = cy - r - 10;

        ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
        ctx.beginPath();
        ctx.roundRect(labelX, labelY - 13, textWidth + 12, 20, 6);
        ctx.fill();

        // Draw label text
        ctx.fillStyle = "#ffffff";
        ctx.fillText(label, cx - textWidth / 2, labelY + 2);

        // Draw file count below
        const countLabel = `${folder.fileCount} files`;
        ctx.font = "11px Inter, sans-serif";
        const countWidth = ctx.measureText(countLabel).width;
        ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
        ctx.fillText(countLabel, cx - countWidth / 2, cy + r + 16);
    }

    // 3. Draw gesture indicator if active
    if (currentGestureLabel) {
        const gx = cw / 2;
        const gy = 30;
        ctx.font = "bold 14px Inter, sans-serif";
        const gw = ctx.measureText(currentGestureLabel).width;

        // Background pill
        ctx.fillStyle = "rgba(139, 92, 246, 0.8)";
        ctx.beginPath();
        ctx.roundRect(gx - gw / 2 - 14, gy - 12, gw + 28, 28, 14);
        ctx.fill();

        // Text
        ctx.fillStyle = "#ffffff";
        ctx.fillText(currentGestureLabel, gx - gw / 2, gy + 5);
    }

    // Convert to base64 JPEG
    const dataUrl = canvasEl.toDataURL("image/jpeg", 0.65);
    return dataUrl.split(",")[1];
}

export function isWebcamActive(): boolean {
    return stream !== null && stream.active;
}
