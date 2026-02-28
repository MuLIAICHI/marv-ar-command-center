import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { COLORS, FONTS } from "../lib/colors";
import { ScanLines } from "../components/ScanLines";

interface Message {
  role: "user" | "marv";
  text: string;
  startFrame: number;
}

const MESSAGES: Message[] = [
  { role: "user", startFrame: 30, text: "What should I focus on today?" },
  { role: "marv", startFrame: 70, text: "You have 8 pending tasks in your SaaS folder. The most critical is the payment integration — it's been flagged for 3 days." },
  { role: "user", startFrame: 140, text: "Tell me about the Projects cluster." },
  { role: "marv", startFrame: 175, text: "Projects contains 4 active folders: SaaS, Research, Code, and Goals. Research has 3 unread notes added this week." },
  { role: "user", startFrame: 230, text: "Summarize my pending tasks." },
  { role: "marv", startFrame: 260, text: "12 total pending tasks — 8 in SaaS, 3 in Research, 1 in Goals. I'd recommend starting with the SaaS payment blocker." },
];

const ChatBubble: React.FC<{ msg: Message }> = ({ msg }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isUser = msg.role === "user";

  const sp = spring({
    frame: Math.max(0, frame - msg.startFrame),
    fps,
    config: { damping: 16, stiffness: 120 },
  });

  const opacity = interpolate(frame - msg.startFrame, [0, 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  if (frame < msg.startFrame) return null;

  return (
    <div
      style={{
        display: "flex",
        justifyContent: isUser ? "flex-end" : "flex-start",
        width: "100%",
        opacity,
        transform: `scale(${sp}) translateX(${isUser ? interpolate(frame - msg.startFrame, [0, 15], [20, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : interpolate(frame - msg.startFrame, [0, 15], [-20, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
      }}
    >
      {!isUser && (
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: "50%",
            background: `linear-gradient(135deg, ${COLORS.accent}, ${COLORS.purple})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            marginRight: 12,
            fontSize: 16,
          }}
        >
          🧠
        </div>
      )}
      <div
        style={{
          maxWidth: 520,
          padding: "14px 20px",
          borderRadius: isUser ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
          background: isUser ? `${COLORS.accent}22` : `${COLORS.purple}22`,
          border: `1px solid ${isUser ? COLORS.accent + "55" : COLORS.purple + "55"}`,
          color: COLORS.text,
          fontFamily: FONTS.mono,
          fontSize: 14,
          lineHeight: 1.6,
        }}
      >
        {!isUser && (
          <div style={{ color: COLORS.accent, fontSize: 11, letterSpacing: 3, marginBottom: 6 }}>
            MARV
          </div>
        )}
        {isUser && (
          <div style={{ color: COLORS.textMuted, fontSize: 11, letterSpacing: 3, marginBottom: 6 }}>
            YOU
          </div>
        )}
        {msg.text}
      </div>
    </div>
  );
};

// Animated audio waveform
const Waveform: React.FC<{ active: boolean }> = ({ active }) => {
  const frame = useCurrentFrame();
  const bars = 24;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 3, height: 40 }}>
      {Array.from({ length: bars }).map((_, i) => {
        const height = active
          ? 4 + Math.abs(Math.sin(frame * 0.15 + i * 0.6)) * 28 + Math.abs(Math.sin(frame * 0.08 + i * 1.1)) * 10
          : 4;
        return (
          <div
            key={i}
            style={{
              width: 3,
              height,
              borderRadius: 2,
              background: active ? COLORS.accent : COLORS.border,
              transition: "background 0.3s",
            }}
          />
        );
      })}
    </div>
  );
};

export const GeminiScene: React.FC = () => {
  const frame = useCurrentFrame();

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Marv is speaking in bursts
  const marvSpeaking =
    (frame > 70 && frame < 130) ||
    (frame > 175 && frame < 220) ||
    (frame > 260 && frame < 270);

  return (
    <AbsoluteFill style={{ background: COLORS.bg, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
            linear-gradient(${COLORS.gridLine} 1px, transparent 1px),
            linear-gradient(90deg, ${COLORS.gridLine} 1px, transparent 1px)
          `,
          backgroundSize: "80px 80px",
        }}
      />

      {/* Left panel: Gemini status */}
      <div
        style={{
          position: "absolute",
          left: 80,
          top: 0,
          bottom: 0,
          width: 380,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 32,
          opacity: titleOpacity,
        }}
      >
        <div>
          <div style={{ color: COLORS.accent, fontFamily: FONTS.mono, fontSize: 12, letterSpacing: 8, marginBottom: 12 }}>
            FEATURE 03
          </div>
          <div style={{ color: COLORS.text, fontFamily: FONTS.mono, fontSize: 38, fontWeight: 700, lineHeight: 1.2 }}>
            Gemini
            <br />
            <span style={{ color: COLORS.accent }}>Live API</span>
          </div>
        </div>

        {/* Waveform */}
        <div
          style={{
            background: `${COLORS.bgSecondary}cc`,
            border: `1px solid ${COLORS.border}`,
            borderRadius: 12,
            padding: "20px 24px",
          }}
        >
          <div style={{ color: COLORS.textMuted, fontFamily: FONTS.mono, fontSize: 11, letterSpacing: 3, marginBottom: 12 }}>
            MARV AUDIO
          </div>
          <Waveform active={marvSpeaking} />
          <div style={{ color: marvSpeaking ? COLORS.accent : COLORS.textMuted, fontFamily: FONTS.mono, fontSize: 11, marginTop: 10, letterSpacing: 2 }}>
            {marvSpeaking ? "● SPEAKING" : "○ LISTENING"}
          </div>
        </div>

        {/* Capabilities */}
        {[
          { icon: "👁️", label: "Sees what you point at" },
          { icon: "🎤", label: "Hears your voice" },
          { icon: "🧠", label: "Multimodal reasoning" },
          { icon: "⚡", label: "Real-time streaming" },
        ].map((cap, i) => {
          const delay = 20 + i * 15;
          const opacity = interpolate(frame - delay, [0, 15], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <div
              key={i}
              style={{
                display: "flex",
                gap: 14,
                alignItems: "center",
                opacity,
              }}
            >
              <span style={{ fontSize: 22 }}>{cap.icon}</span>
              <span style={{ color: COLORS.textMuted, fontFamily: FONTS.mono, fontSize: 14 }}>
                {cap.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Right panel: Chat */}
      <div
        style={{
          position: "absolute",
          left: 520,
          right: 80,
          top: 100,
          bottom: 100,
          display: "flex",
          flexDirection: "column",
          gap: 20,
          overflow: "hidden",
        }}
      >
        {/* Chat header */}
        <div
          style={{
            background: `${COLORS.bgSecondary}ee`,
            border: `1px solid ${COLORS.border}`,
            borderRadius: "12px 12px 0 0",
            padding: "16px 24px",
            display: "flex",
            alignItems: "center",
            gap: 14,
            opacity: interpolate(frame, [5, 20], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: "50%",
              background: `linear-gradient(135deg, ${COLORS.accent}, ${COLORS.purple})`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 20,
            }}
          >
            🧠
          </div>
          <div>
            <div style={{ color: COLORS.text, fontFamily: FONTS.mono, fontSize: 15, fontWeight: 700 }}>Marv</div>
            <div style={{ color: marvSpeaking ? COLORS.green : COLORS.accent, fontFamily: FONTS.mono, fontSize: 11, letterSpacing: 2 }}>
              {marvSpeaking ? "● Speaking" : "● Connected"}
            </div>
          </div>
          <div style={{ marginLeft: "auto", color: COLORS.textMuted, fontFamily: FONTS.mono, fontSize: 11 }}>
            Gemini 2.0 Flash
          </div>
        </div>

        {/* Messages */}
        <div
          style={{
            flex: 1,
            background: `${COLORS.bg}dd`,
            border: `1px solid ${COLORS.border}`,
            borderTop: "none",
            borderRadius: "0 0 12px 12px",
            padding: "24px",
            display: "flex",
            flexDirection: "column",
            gap: 20,
            overflow: "hidden",
          }}
        >
          {MESSAGES.map((msg, i) => (
            <ChatBubble key={i} msg={msg} />
          ))}
        </div>
      </div>

      <ScanLines opacity={0.02} />
    </AbsoluteFill>
  );
};
