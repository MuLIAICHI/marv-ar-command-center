import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { COLORS, FONTS } from "../lib/colors";
import { ScanLines } from "../components/ScanLines";

interface Tech {
  icon: string;
  name: string;
  role: string;
  color: string;
  delay: number;
}

const STACK: Tech[] = [
  { icon: "𝗧𝗦", name: "TypeScript", role: "Frontend language", color: "#3178c6", delay: 20 },
  { icon: "⚡", name: "Vite", role: "Build tool & dev server", color: "#646cff", delay: 40 },
  { icon: "📊", name: "D3.js", role: "Force-directed graph", color: "#f9a03c", delay: 60 },
  { icon: "🖐️", name: "MediaPipe", role: "Hand landmark tracking", color: "#00e5ff", delay: 80 },
  { icon: "🧠", name: "Gemini API", role: "Multimodal AI (Live)", color: "#4285f4", delay: 100 },
  { icon: "🚀", name: "Express", role: "Backend API server", color: "#68d391", delay: 120 },
];

const TechBadge: React.FC<{ tech: Tech }> = ({ tech }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const sp = spring({
    frame: Math.max(0, frame - tech.delay),
    fps,
    config: { damping: 14, stiffness: 90 },
  });

  const opacity = interpolate(frame - tech.delay, [0, 15], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        transform: `scale(${sp})`,
        opacity,
        background: `${tech.color}12`,
        border: `1px solid ${tech.color}55`,
        borderRadius: 16,
        padding: "28px 32px",
        display: "flex",
        flexDirection: "column",
        gap: 12,
        alignItems: "center",
        width: 220,
        boxShadow: `0 0 30px ${tech.color}22`,
      }}
    >
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: 16,
          background: `${tech.color}22`,
          border: `2px solid ${tech.color}66`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 28,
        }}
      >
        {tech.icon}
      </div>
      <div style={{ color: COLORS.text, fontFamily: FONTS.mono, fontSize: 18, fontWeight: 700, textAlign: "center" }}>
        {tech.name}
      </div>
      <div style={{ color: COLORS.textMuted, fontFamily: FONTS.mono, fontSize: 12, textAlign: "center", lineHeight: 1.4 }}>
        {tech.role}
      </div>
    </div>
  );
};

export const TechStack: React.FC = () => {
  const frame = useCurrentFrame();

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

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

      <AbsoluteFill
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 56,
        }}
      >
        {/* Title */}
        <div style={{ textAlign: "center", opacity: titleOpacity }}>
          <div style={{ color: COLORS.accent, fontFamily: FONTS.mono, fontSize: 12, letterSpacing: 8, marginBottom: 12 }}>
            BUILT WITH
          </div>
          <div style={{ color: COLORS.text, fontFamily: FONTS.mono, fontSize: 44, fontWeight: 700 }}>
            The Tech Stack
          </div>
        </div>

        {/* Badges grid */}
        <div
          style={{
            display: "flex",
            gap: 28,
            flexWrap: "wrap",
            justifyContent: "center",
            maxWidth: 1400,
          }}
        >
          {STACK.map((tech, i) => (
            <TechBadge key={i} tech={tech} />
          ))}
        </div>

        {/* Footer note */}
        <div
          style={{
            color: COLORS.textMuted,
            fontFamily: FONTS.mono,
            fontSize: 13,
            letterSpacing: 3,
            opacity: interpolate(frame, [150, 180], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          NO BROWSER EXTENSIONS · NO EXTRA HARDWARE · JUST A WEBCAM + MIC
        </div>
      </AbsoluteFill>

      <ScanLines opacity={0.02} />
    </AbsoluteFill>
  );
};
