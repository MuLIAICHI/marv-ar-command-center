import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate } from "remotion";
import { COLORS, FONTS } from "../lib/colors";
import { ScanLines } from "../components/ScanLines";
import { Callout } from "../components/Callout";
import { GraphNodes } from "../components/GraphNodes";

// Drop your screen recording at video/public/graph-demo.mp4 and
// replace the placeholder below with:
//   import { Video, staticFile } from "remotion";
//   <Video src={staticFile("graph-demo.mp4")} style={{ width: "100%", height: "100%" }} />

const WebcamFrame: React.FC<{ children: React.ReactNode; opacity: number }> = ({
  children,
  opacity,
}) => (
  <div
    style={{
      width: 1100,
      height: 700,
      borderRadius: 16,
      border: `1px solid ${COLORS.accent}44`,
      background: "#080812",
      overflow: "hidden",
      position: "relative",
      boxShadow: `0 0 60px ${COLORS.accentGlow}, inset 0 0 30px rgba(0,0,0,0.6)`,
      opacity,
    }}
  >
    {children}
    {/* Corner brackets */}
    <div style={{ position: "absolute", top: 16, left: 16, width: 30, height: 30, borderTop: `2px solid ${COLORS.accent}`, borderLeft: `2px solid ${COLORS.accent}` }} />
    <div style={{ position: "absolute", top: 16, right: 16, width: 30, height: 30, borderTop: `2px solid ${COLORS.accent}`, borderRight: `2px solid ${COLORS.accent}` }} />
    <div style={{ position: "absolute", bottom: 16, left: 16, width: 30, height: 30, borderBottom: `2px solid ${COLORS.accent}`, borderLeft: `2px solid ${COLORS.accent}` }} />
    <div style={{ position: "absolute", bottom: 16, right: 16, width: 30, height: 30, borderBottom: `2px solid ${COLORS.accent}`, borderRight: `2px solid ${COLORS.accent}` }} />
    {/* REC indicator */}
    <div style={{ position: "absolute", top: 20, left: "50%", transform: "translateX(-50%)", display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#ff4444", boxShadow: "0 0 8px #ff4444" }} />
      <span style={{ color: COLORS.textMuted, fontFamily: FONTS.mono, fontSize: 11, letterSpacing: 3 }}>LIVE</span>
    </div>
  </div>
);

export const GraphScene: React.FC = () => {
  const frame = useCurrentFrame();

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const titleY = interpolate(frame, [0, 20], [-20, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const frameOpacity = interpolate(frame, [15, 40], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        background: COLORS.bg,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 32,
      }}
    >
      {/* Background grid */}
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

      {/* Title */}
      <div
        style={{
          opacity: titleOpacity,
          transform: `translateY(${titleY}px)`,
          textAlign: "center",
        }}
      >
        <div style={{ color: COLORS.accent, fontFamily: FONTS.mono, fontSize: 12, letterSpacing: 8, marginBottom: 8 }}>
          FEATURE 01
        </div>
        <div style={{ color: COLORS.text, fontFamily: FONTS.mono, fontSize: 40, fontWeight: 700, letterSpacing: 2 }}>
          AR Knowledge Graph
        </div>
      </div>

      {/* Webcam frame with graph inside */}
      <div style={{ position: "relative" }}>
        <WebcamFrame opacity={frameOpacity}>
          {/* Placeholder: replace with <Video> when recording is ready */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "radial-gradient(ellipse at center, #0d0d25 0%, #060610 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <GraphNodes width={1000} height={620} />
          </div>

          {/* Hover indicator */}
          <div
            style={{
              position: "absolute",
              left: 390 + Math.sin(frame * 0.04) * 30,
              top: 220 + Math.cos(frame * 0.035) * 20,
              width: 24,
              height: 24,
              borderRadius: "50%",
              border: `2px solid ${COLORS.accent}`,
              boxShadow: `0 0 16px ${COLORS.accent}`,
              opacity: interpolate(frame, [60, 80], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          />
        </WebcamFrame>

        {/* Callouts */}
        <Callout label="Force-directed graph" sublabel="D3.js simulation" x={1120} y={180} delay={60} direction="right" />
        <Callout label="Vault folders as nodes" sublabel="Live file structure" x={1120} y={300} delay={80} direction="right" />
        <Callout label="Floating in camera space" sublabel="AR overlay" x={1120} y={420} delay={100} direction="right" />
        <Callout label="Hand cursor" sublabel="MediaPipe landmark" x={-280} y={250} delay={120} direction="left" />
      </div>

      <ScanLines opacity={0.02} />
    </AbsoluteFill>
  );
};
