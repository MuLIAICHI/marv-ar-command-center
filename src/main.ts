/**
 * Command Center — Main entry point.
 * Flow: Welcome → Camera → AR graph overlay → MediaPipe gestures → Gemini AI.
 */

import { VaultGraph, GraphNode, getFolderColor } from "./graph";
import { startWebcam, stopWebcam, captureFrame, isWebcamActive, setFolderOverlays, setGestureLabel } from "./webcam";
import { startMicrophone, stopMicrophone, isMicActive } from "./audio";
import {
    connectGeminiLive,
    sendVideoFrame,
    sendAudioChunk,
    sendTextMessage,
    isConnected,
    disconnect,
} from "./gemini-live";
import { initGestureTracking, startGestureTracking, stopGestureTracking, HandState } from "./gestures";

// ── State ──────────────────────────────────────────────────────────

let graph: VaultGraph;
let frameInterval: number | null = null;
let vaultData: any = null;
let vaultContext = "";

// Gesture state
let hoveredNodeId: string | null = null;
let hoverStartTime = 0;
let grabbedNodeId: string | null = null;
let lastGeminiDescribeTime = 0;
const HOVER_DESCRIBE_DELAY = 800;  // 0.8s hover → Gemini describes
const DESCRIBE_COOLDOWN = 3000;    // Don't describe same folder again for 3s

// ── DOM refs ───────────────────────────────────────────────────────

const welcomeScreen = document.getElementById("welcome-screen")!;
const btnStart = document.getElementById("btn-start")!;
const loadingStatus = document.getElementById("loading-status")!;
const app = document.getElementById("app")!;
const btnMic = document.getElementById("btn-mic")!;
const btnCam = document.getElementById("btn-cam")!;
const sessionIndicator = document.getElementById("session-indicator")!;
const statsEl = document.getElementById("stats")!;
const transcriptLog = document.getElementById("transcript-log")!;
const textInput = document.getElementById("text-input") as HTMLInputElement;
const btnSend = document.getElementById("btn-send")!;
const folderLegend = document.getElementById("folder-legend")!;
const handCursor = document.getElementById("hand-cursor")!;
const cursorLabel = document.getElementById("cursor-label")!;
const gestureStatus = document.getElementById("gesture-status")!;
const gestureIcon = document.getElementById("gesture-icon")!;
const gestureText = document.getElementById("gesture-text")!;

// ── Initialize ─────────────────────────────────────────────────────

function init() {
    spawnParticles();

    // Pre-load vault data and MediaPipe while user sees welcome
    loadingStatus.textContent = "Loading vault data...";
    fetchVault().then(() => {
        loadingStatus.textContent = "Loading hand tracking model...";
        return initGestureTracking();
    }).then(() => {
        loadingStatus.textContent = "✅ Ready — press the button!";
    }).catch((err) => {
        console.error("Init error:", err);
        loadingStatus.textContent = "Ready (hand tracking may load on start)";
    });

    btnStart.addEventListener("click", activateCamera);
    btnMic.addEventListener("click", toggleMic);
    btnCam.addEventListener("click", toggleCam);
    btnSend.addEventListener("click", handleSendText);
    textInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") handleSendText();
    });
}

// ── Welcome → AR transition ────────────────────────────────────────

async function activateCamera() {
    btnStart.textContent = "Starting...";
    (btnStart as HTMLButtonElement).disabled = true;

    try {
        await startWebcam();

        // Fade out welcome
        welcomeScreen.classList.add("leaving");
        await new Promise((r) => setTimeout(r, 600));
        welcomeScreen.style.display = "none";

        // Show AR app
        app.classList.remove("hidden");
        btnCam.classList.add("active");

        // Init graph overlay
        graph = new VaultGraph("#graph-svg");
        graph.setOnNodeClick(showNodeInfo);

        if (vaultData) {
            renderVault(vaultData);
        }

        // Start frame streaming to Gemini
        startFrameCapture();

        // Start gesture tracking
        const video = document.getElementById("webcam-video") as HTMLVideoElement;
        try {
            await initGestureTracking();
        } catch (_) {
            // Already initialized during welcome screen
        }
        startGestureTracking(video, handleGesture);
        gestureText.textContent = "Hand tracking active";
        gestureStatus.classList.add("tracking");

        addTranscript("system", "🖐️ AR mode active — point at folders to explore");

        // Auto-start mic + Gemini
        await toggleMic();

    } catch (err) {
        btnStart.innerHTML = `<span class="start-icon">📷</span> <span>Try Again</span>`;
        (btnStart as HTMLButtonElement).disabled = false;
        console.error("Camera error:", err);
    }
}

// ── Gesture Handler ────────────────────────────────────────────────

function handleGesture(hand: HandState | null) {
    if (!hand) {
        // No hand detected
        handCursor.classList.add("hidden");
        gestureIcon.textContent = "👋";
        gestureText.textContent = "Show your hand";
        gestureStatus.classList.remove("tracking");
        gestureStatus.classList.add("no-hand");

        // Release any grabbed node
        if (grabbedNodeId) {
            graph.releaseNode(grabbedNodeId);
            grabbedNodeId = null;
        }
        hoveredNodeId = null;
        graph.highlightNode(null);
        return;
    }

    // Update cursor position on screen
    const screenX = hand.x * window.innerWidth;
    const screenY = hand.y * window.innerHeight;

    handCursor.classList.remove("hidden");
    handCursor.style.left = `${screenX - 10}px`;
    handCursor.style.top = `${screenY - 10}px`;

    gestureStatus.classList.remove("no-hand");
    gestureStatus.classList.add("tracking");

    // Find node under finger
    const nearNode = graph.findNodeAtScreen(screenX, screenY);

    // ── Pinch = grab and drag ──────────────────────────────
    if (hand.isPinching) {
        handCursor.classList.add("pinching");
        gestureIcon.textContent = "✊";

        if (nearNode && !grabbedNodeId) {
            // Start grab
            grabbedNodeId = nearNode.id;
            gestureText.textContent = `Grabbing: ${nearNode.title.replace(/📁 |📄 /g, "")}`;
        }

        if (grabbedNodeId) {
            // Move grabbed node
            graph.moveNodeToScreen(grabbedNodeId, screenX, screenY);
        }
    } else {
        handCursor.classList.remove("pinching");

        // Release grab
        if (grabbedNodeId) {
            graph.releaseNode(grabbedNodeId);
            grabbedNodeId = null;
        }

        // ── Point = hover and describe ─────────────────────
        if (nearNode) {
            gestureIcon.textContent = "👆";
            const label = nearNode.title.replace(/📁 |📄 /g, "");
            gestureText.textContent = `Pointing: ${label}`;
            cursorLabel.textContent = label;
            cursorLabel.style.display = "";

            // Tell webcam to annotate frames with current gesture
            setGestureLabel(`👆 Pointing at: ${label}`);

            graph.highlightNode(nearNode.id);

            // Track hover time
            if (hoveredNodeId !== nearNode.id) {
                hoveredNodeId = nearNode.id;
                hoverStartTime = Date.now();
            } else {
                // Been hovering — trigger Gemini describe
                const hoverDuration = Date.now() - hoverStartTime;
                const timeSinceDescribe = Date.now() - lastGeminiDescribeTime;

                if (
                    hoverDuration > HOVER_DESCRIBE_DELAY &&
                    timeSinceDescribe > DESCRIBE_COOLDOWN &&
                    isConnected()
                ) {
                    lastGeminiDescribeTime = Date.now();
                    triggerFolderDescribe(nearNode);
                }
            }
        } else {
            gestureIcon.textContent = "🖐️";
            gestureText.textContent = "Tracking hand";
            cursorLabel.style.display = "none";
            setGestureLabel(null);
            graph.highlightNode(null);
            hoveredNodeId = null;
        }
    }
}

function triggerFolderDescribe(node: GraphNode) {
    const name = node.title.replace(/📁 |📄 /g, "");
    const msg = node.isFolder
        ? `I'm pointing at the "${name}" folder on my graph. Tell me about this folder — what files are in it, what tasks are pending, and what should I focus on here?`
        : `I'm pointing at the file "${name}" on my graph. Tell me what this file is about and any tasks associated with it.`;

    addTranscript("system", `👆 Pointing at: ${node.title}`);
    sendTextMessage(msg);
}

// ── Vault data ─────────────────────────────────────────────────────

async function fetchVault() {
    try {
        const res = await fetch("/api/vault");
        vaultData = await res.json();
        vaultContext = buildVaultContext(vaultData);
    } catch (err) {
        console.error("Vault load error:", err);
    }
}

function renderVault(data: any) {
    graph.render(data);

    statsEl.innerHTML = `
        <div class="stat-item">📄 <span class="stat-value">${data.stats.totalFiles}</span> files</div>
        <div class="stat-item">✅ <span class="stat-value">${data.stats.completedTasks}/${data.stats.totalTasks}</span> tasks</div>
        <div class="stat-item">🔗 <span class="stat-value">${data.edges.length}</span> links</div>
    `;

    const folders: string[] = data.stats.folders;
    folderLegend.innerHTML = folders
        .map(
            (f: string) =>
                `<div class="legend-item">
                    <span class="legend-dot" style="background:${getFolderColor(f)}"></span>
                    ${f}
                </div>`
        )
        .join("");
}

// ── Vault context for Gemini ───────────────────────────────────────

function buildVaultContext(data: any): string {
    const folderSummary = data.stats.folders
        .map((f: string) => {
            const count = data.nodes.filter((n: any) => n.folder === f).length;
            return `${f} (${count} files)`;
        })
        .join(", ");

    const pendingTasks = data.tasks
        .filter((t: any) => !t.completed)
        .slice(0, 15)
        .map((t: any) => `- [ ] ${t.text} (${t.file})`)
        .join("\n");

    const folderContents = data.stats.folders
        .map((f: string) => {
            const files = data.nodes.filter((n: any) => n.folder === f);
            const fileList = files
                .map((n: any) => {
                    const taskInfo =
                        n.tasks?.length > 0
                            ? ` [${n.tasks.filter((t: any) => t.completed).length}/${n.tasks.length} tasks]`
                            : "";
                    return `  • ${n.title}${taskInfo}`;
                })
                .join("\n");
            return `📁 ${f}:\n${fileList}`;
        })
        .join("\n\n");

    return `
The user's Obsidian vault has ${data.stats.totalFiles} files in folders: ${folderSummary}.
Tasks: ${data.stats.totalTasks} total, ${data.stats.completedTasks} completed.

VAULT STRUCTURE:
${folderContents}

Pending tasks:
${pendingTasks}

VISUAL CONTEXT: The user sees their webcam fullscreen with a graph OVERLAY on top. Folder hubs are large colored circles, files orbit around them. The user can POINT at and GRAB nodes with their hand. When they hover a folder for 1.5 seconds, you'll receive a message asking you to describe it.
    `.trim();
}

// ── Gemini session ─────────────────────────────────────────────────

async function startGeminiSession() {
    setSessionStatus("connecting");
    addTranscript("system", "Connecting to Marv...");

    try {
        const tokenRes = await fetch("/api/token");
        const { apiKey } = await tokenRes.json();

        const systemPrompt = `You are MARV — an AI command center assistant for Mustapha Liaichi, an AI Engineer.

You are embedded in an AR-style web app. The user sees their webcam feed fullscreen with a knowledge graph overlaid on top.

WHAT YOU CAN SEE: The video frames you receive contain BOTH the webcam feed AND the graph overlay composited together. You can see colored circles (folder clusters) with labels like "📁 Ayautomate", "📁 ClickUp", "📁 saas", "📁 Fun Stuff", etc. Smaller dots orbiting them are individual files.

GESTURE SYSTEM: The app uses MediaPipe hand tracking to detect where the user is pointing. When they hover on a folder for 0.8 seconds, the system sends you a text message telling you EXACTLY which folder they're pointing at. You should then describe that folder's contents in detail.

The user can also ask you verbally. If they say "what am I pointing at?" or "tell me about this folder", look at the video feed to see which folder cluster their hand is near, and also check for any recent gesture text messages.

You can SEE and HEAR the user through their webcam and mic.

Your personality: sharp, concise, proactive, slightly witty. Like Jarvis, but named Marv.

${vaultContext}

BEHAVIORS:
- When told the user is pointing at a folder, describe it in detail: list ALL its files, topics covered, pending tasks, and give actionable recommendations
- When you can see the user pointing at part of the screen in the video, try to identify which folder cluster their hand is near based on position and color
- Keep responses conversational and SHORT — you're speaking out loud
- When asked "what should I focus on", analyze pending tasks and recommend priorities
- Greet briefly on first connect: "Hey, Marv here. Your command center is live — point at any folder to explore."`;

        await connectGeminiLive(apiKey, systemPrompt, {
            onConnected: () => {
                setSessionStatus("connected");
                addTranscript("system", "🟢 Marv is live");
            },
            onDisconnected: () => {
                setSessionStatus("offline");
                addTranscript("system", "🔴 Marv disconnected");
            },
            onTextResponse: (text) => {
                addTranscript("ai", text);
            },
            onAudioResponse: () => { },
            onError: (error) => {
                addTranscript("system", `⚠️ Error: ${error}`);
                setSessionStatus("offline");
            },
            onInterrupted: () => { },
        });
    } catch (err) {
        addTranscript("system", "⚠️ Failed to connect to Marv");
        setSessionStatus("offline");
    }
}

// ── Controls ───────────────────────────────────────────────────────

async function toggleMic() {
    if (isMicActive()) {
        stopMicrophone();
        btnMic.classList.remove("active");
        addTranscript("system", "🎙️ Mic off");
    } else {
        try {
            await startMicrophone((base64Pcm) => {
                sendAudioChunk(base64Pcm);
            });
            btnMic.classList.add("active");
            addTranscript("system", "🎙️ Mic on");

            if (!isConnected()) {
                await startGeminiSession();
            }
        } catch (err) {
            addTranscript("system", "⚠️ Mic access denied");
        }
    }
}

async function toggleCam() {
    if (isWebcamActive()) {
        stopWebcam();
        stopFrameCapture();
        stopGestureTracking();
        btnCam.classList.remove("active");
        handCursor.classList.add("hidden");
        addTranscript("system", "📷 Camera off");
    } else {
        try {
            await startWebcam();
            startFrameCapture();

            const video = document.getElementById("webcam-video") as HTMLVideoElement;
            startGestureTracking(video, handleGesture);

            btnCam.classList.add("active");
            addTranscript("system", "📷 Camera on");
        } catch (err) {
            addTranscript("system", "⚠️ Camera access denied");
        }
    }
}

function startFrameCapture() {
    frameInterval = window.setInterval(() => {
        // Push current folder positions to webcam for annotation
        if (graph) {
            setFolderOverlays(graph.getFolderScreenPositions());
        }

        const frame = captureFrame();
        if (frame && isConnected()) {
            sendVideoFrame(frame);
        }
    }, 1000);
}

function stopFrameCapture() {
    if (frameInterval !== null) {
        clearInterval(frameInterval);
        frameInterval = null;
    }
}

async function handleSendText() {
    const text = textInput.value.trim();
    if (!text) return;

    textInput.value = "";
    addTranscript("user", text);

    if (!isConnected()) {
        await startGeminiSession();
        await new Promise((r) => setTimeout(r, 1000));
    }

    sendTextMessage(text);
}

// ── Node Info Panel ────────────────────────────────────────────────

function showNodeInfo(node: GraphNode) {
    const panel = document.getElementById("node-info")!;
    const title = document.getElementById("node-info-title")!;
    const body = document.getElementById("node-info-body")!;

    title.textContent = node.title;

    let html = "";

    if (node.isFolder) {
        html += `<div class="info-folder">📁 Folder — ${node.fileCount} files</div>`;
        html += `<p style="margin-top:8px;">Tasks: ${node.tasks.filter((t) => t.completed).length}/${node.tasks.length} completed</p>`;
    } else {
        html += `<div class="info-folder">📄 ${node.folder}</div>`;
        if (node.excerpt) {
            html += `<div class="info-excerpt">${node.excerpt}</div>`;
        }
        if (node.tags.length > 0) {
            html += `<p style="margin-top:8px;color:var(--accent-violet)">🏷️ ${node.tags.map((t) => `#${t}`).join(" ")}</p>`;
        }
    }

    if (node.tasks.length > 0) {
        html += `<div class="info-tasks">`;
        for (const task of node.tasks) {
            const cls = task.completed ? "task-item completed" : "task-item";
            const icon = task.completed ? "✅" : "⬜";
            html += `<div class="${cls}">${icon} ${task.text}</div>`;
        }
        html += `</div>`;
    }

    body.innerHTML = html;
    panel.style.display = "block";
}

// ── Transcript ─────────────────────────────────────────────────────

function addTranscript(role: "user" | "ai" | "system", text: string) {
    const entry = document.createElement("div");
    entry.className = `transcript-entry ${role}`;
    entry.textContent = text;
    transcriptLog.appendChild(entry);
    transcriptLog.scrollTop = transcriptLog.scrollHeight;
}

// ── Session status ─────────────────────────────────────────────────

function setSessionStatus(status: "offline" | "connecting" | "connected") {
    sessionIndicator.className = `session-indicator ${status}`;
    const label = sessionIndicator.querySelector(".label")!;
    label.textContent = status === "connected" ? "Live" : status === "connecting" ? "Connecting..." : "Offline";
}

// ── Particles ──────────────────────────────────────────────────────

function spawnParticles() {
    const container = document.getElementById("particles");
    if (!container) return;

    for (let i = 0; i < 30; i++) {
        const p = document.createElement("div");
        p.className = "particle";
        p.style.left = `${Math.random() * 100}%`;
        p.style.animationDuration = `${6 + Math.random() * 8}s`;
        p.style.animationDelay = `${Math.random() * 6}s`;
        p.style.width = p.style.height = `${2 + Math.random() * 3}px`;
        const colors = ["#8b5cf6", "#3b82f6", "#10b981", "#f59e0b", "#06b6d4"];
        p.style.background = colors[Math.floor(Math.random() * colors.length)];
        container.appendChild(p);
    }
}

// ── Boot ───────────────────────────────────────────────────────────

init();
