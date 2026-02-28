
# Marv - AR Command Center 🧠

**Marv** is an AR-style web application command center built for an AI Engineer. It overlays a 2D/3D knowledge graph of an Obsidian Vault directly onto your webcam feed. By using **MediaPipe Hand Tracking** and the **Google Gemini Live API**, Marv allows you to point at, grab, and verbally interact with your vault's folders and files in real time.

## ✨ Features

- **AR Knowledge Graph Overlay**: Visualizes your Obsidian vault (folders, files, and tasks) as an interactive network orbiting around you.
- **Hand Tracking & Gestures**: Powered by MediaPipe. 
  - 👆 **Point**: Hover over a folder cluster for ~1 second to have Marv automatically read out and analyze its contents.
  - ✊ **Grab & Drag**: Pinch to grab nodes and move them around your physical space.
- **Real-time AI Assistant (Marv)**: Connected to the Gemini Live API. Marv can see what you are pointing at and hear your voice. Ask "What should I focus on here?" or "What am I pointing at?" and Marv will provide actionable recommendations, read pending tasks, and summarize context.
- **Vault Integration**: Connects directly to your local Obsidian vault to fetch files, structure, and pending tasks.

## 🛠️ Tech Stack

- **Frontend**: TypeScript, Vite, D3.js (Force-directed graph), MediaPipe Tasks Vision.
- **Backend API**: Node.js, Express, tsx.
- **AI Core**: `@google/genai` (Gemini Live API) with multimodal (vision + audio) streaming.

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- A local Obsidian vault
- A Google Gemini API key

### Installation

1. Clone the repository and navigate to the project directory:
   ```bash
   cd commandCenter
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   Create a `.env` file in the root directory and add the following:
   ```env
   GEMINI_API_KEY=your_google_gemini_api_key
   OBSIDIAN_VAULT_PATH=/absolute/path/to/your/obsidian/vault
   ```

### Running the App

Start the development server (runs both the Vite client API and the Express backend concurrently):
```bash
npm run dev
```

The app will be available at `http://localhost:5173/` (or the port Vite assigns) and the API will be running on `http://localhost:3001/`.

## 📌 Usage

1. **Launch**: Open the web app. You will see a welcome screen while the hand tracking model and vault data load.
2. **Start Camera & Mic**: Click "Start System" to activate the webcam and microphone.
3. **Interact**: 
   - Move your hand in view to see the tracking cursor.
   - Point your index finger at a colored folder cluster to highlight it and ask Marv about it.
   - Speak to Marv out loud. For example, "Tell me about this folder," or "Summarize the pending tasks in my SaaS projects."

## 📜 License
Private setup.
