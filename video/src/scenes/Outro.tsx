import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { COLORS, FONTS } from "../lib/colors";
import { ScanLines } from "../components/ScanLines";

export const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoScale = spring({
    frame: Math.max(0, frame - 5),
    fps,
    config: { damping: 14, stiffness: 65 },
  });

  const subtitleOpacity = interpolate(frame, [30, 55], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const tagsOpacity = interpolate(frame, [55, 80], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const ctaOpacity = interpolate(frame, [80, 110], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const glowPulse = 50 + Math.sin(frame * 0.1) * 20;

  return (
    <AbsoluteFill style={{ background: COLORS.bg, overflow: "hidden" }}>
      {/* Grid */}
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

      {/* Radial glow behind logo */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 600,
          height: 600,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${COLORS.accentGlow} 0%, transparent 70%)`,
          opacity: interpolate(frame, [0, 30], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />

      {/* Corner brackets */}
      {(() => {
        const b = `2px solid ${COLORS.accent}`;
        const op = interpolate(frame, [0, 15], [0, 0.6], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const s: React.CSSProperties = { position: "absolute", width: 60, height: 60, opacity: op };
        return (
          <>
            <div style={{ ...s, top: 48, left: 48, borderTop: b, borderLeft: b }} />
            <div style={{ ...s, top: 48, right: 48, borderTop: b, borderRight: b }} />
            <div style={{ ...s, bottom: 48, left: 48, borderBottom: b, borderLeft: b }} />
            <div style={{ ...s, bottom: 48, right: 48, borderBottom: b, borderRight: b }} />
          </>
        );
      })()}

      <AbsoluteFill
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 24,
        }}
      >
        {/* MARV logo */}
        <div
          style={{
            transform: `scale(${logoScale})`,
            fontSize: 140,
            fontWeight: 900,
            color: COLORS.accent,
            letterSpacing: 40,
            textShadow: `
              0 0 ${glowPulse}px ${COLORS.accent},
              0 0 ${glowPulse * 2}px ${COLORS.accentGlow}
            `,
            fontFamily: FONTS.mono,
            lineHeight: 1,
          }}
        >
          MARV
        </div>

        {/* Tagline */}
        <div
          style={{
            color: COLORS.text,
            fontFamily: FONTS.mono,
            fontSize: 24,
            letterSpacing: 6,
            opacity: subtitleOpacity,
          }}
        >
          AR Command Center for AI Engineers
        </div>

        {/* Tags */}
        <div
          style={{
            display: "flex",
            gap: 16,
            marginTop: 8,
            opacity: tagsOpacity,
          }}
        >
          {["#AugmentedReality", "#ObsidianVault", "#GeminiAI", "#MediaPipe"].map((tag) => (
            <div
              key={tag}
              style={{
                color: COLORS.accent,
                fontFamily: FONTS.mono,
                fontSize: 13,
                padding: "6px 14px",
                border: `1px solid ${COLORS.accent}44`,
                borderRadius: 6,
                background: `${COLORS.accent}0d`,
              }}
            >
              {tag}
            </div>
          ))}
        </div>

        {/* CTA */}
        <div
          style={{
            marginTop: 24,
            opacity: ctaOpacity,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
          }}
        >
          <div
            style={{
              color: COLORS.text,
              fontFamily: FONTS.mono,
              fontSize: 16,
              padding: "14px 40px",
              border: `1px solid ${COLORS.accent}`,
              borderRadius: 8,
              background: `${COLORS.accent}18`,
              letterSpacing: 4,
              boxShadow: `0 0 20px ${COLORS.accentGlow}`,
            }}
          >
            OPEN SOURCE · PRIVATE SETUP
          </div>
          <div style={{ color: COLORS.textMuted, fontFamily: FONTS.mono, fontSize: 12, letterSpacing: 3 }}>
            TypeScript · D3.js · MediaPipe · Gemini · Vite · Express
          </div>
        </div>
      </AbsoluteFill>

      <ScanLines />
    </AbsoluteFill>
  );
};
