import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from "remotion";
import { COLORS, FONTS } from "../lib/colors";
import { ScanLines } from "../components/ScanLines";

const GridBg: React.FC = () => (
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
);

const CornerBrackets: React.FC<{ opacity: number }> = ({ opacity }) => {
  const size = 60;
  const border = `2px solid ${COLORS.accent}`;
  return (
    <>
      <div style={{ position: "absolute", top: 48, left: 48, width: size, height: size, opacity, borderTop: border, borderLeft: border }} />
      <div style={{ position: "absolute", top: 48, right: 48, width: size, height: size, opacity, borderTop: border, borderRight: border }} />
      <div style={{ position: "absolute", bottom: 48, left: 48, width: size, height: size, opacity, borderBottom: border, borderLeft: border }} />
      <div style={{ position: "absolute", bottom: 48, right: 48, width: size, height: size, opacity, borderBottom: border, borderRight: border }} />
    </>
  );
};

export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleScale = spring({
    frame: Math.max(0, frame - 5),
    fps,
    config: { damping: 15, stiffness: 65, mass: 1 },
  });

  const SUBTITLE = "AR COMMAND CENTER";
  const charsToShow = Math.floor(
    interpolate(frame, [35, 88], [0, SUBTITLE.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );

  const taglineOpacity = interpolate(frame, [78, 108], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const bracketOpacity = interpolate(frame, [0, 15], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const glowPulse = 70 + Math.sin(frame * 0.12) * 25;
  const loadProgress = interpolate(frame, [0, 95], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: COLORS.bg, overflow: "hidden" }}>
      <GridBg />
      <CornerBrackets opacity={bracketOpacity} />

      <AbsoluteFill
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 18,
        }}
      >
        {/* System label */}
        <div
          style={{
            color: COLORS.accent,
            fontFamily: FONTS.mono,
            fontSize: 13,
            letterSpacing: 8,
            opacity: interpolate(frame, [8, 25], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          // SYSTEM INITIALIZED
        </div>

        {/* MARV title */}
        <div
          style={{
            transform: `scale(${titleScale})`,
            fontSize: 200,
            fontWeight: 900,
            color: COLORS.accent,
            letterSpacing: 48,
            textShadow: `
              0 0 ${glowPulse}px ${COLORS.accent},
              0 0 ${glowPulse * 2}px ${COLORS.accentGlow},
              0 0 ${glowPulse * 4}px ${COLORS.accentGlow}
            `,
            fontFamily: FONTS.mono,
            lineHeight: 1,
            userSelect: "none",
          }}
        >
          MARV
        </div>

        {/* Typewriter subtitle */}
        <div
          style={{
            color: COLORS.text,
            fontFamily: FONTS.mono,
            fontSize: 28,
            letterSpacing: 14,
            height: 42,
          }}
        >
          {SUBTITLE.slice(0, charsToShow)}
          {charsToShow < SUBTITLE.length && (
            <span style={{ opacity: frame % 20 < 10 ? 1 : 0, color: COLORS.accent }}>
              █
            </span>
          )}
        </div>

        {/* Tagline */}
        <div
          style={{
            color: COLORS.textMuted,
            fontFamily: FONTS.mono,
            fontSize: 15,
            letterSpacing: 5,
            opacity: taglineOpacity,
            marginTop: 8,
          }}
        >
          OBSIDIAN VAULT · MEDIAPIPE · GEMINI AI
        </div>
      </AbsoluteFill>

      {/* Bottom status bar */}
      <div
        style={{
          position: "absolute",
          bottom: 48,
          left: 96,
          right: 96,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          opacity: interpolate(frame, [0, 12], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        <div style={{ color: COLORS.textMuted, fontFamily: FONTS.mono, fontSize: 11, letterSpacing: 3 }}>
          LOADING VAULT DATA...
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 200, height: 2, background: COLORS.border, borderRadius: 1 }}>
            <div
              style={{
                width: `${loadProgress}%`,
                height: "100%",
                background: COLORS.accent,
                borderRadius: 1,
                boxShadow: `0 0 8px ${COLORS.accent}`,
              }}
            />
          </div>
          <div style={{ color: COLORS.accent, fontFamily: FONTS.mono, fontSize: 11 }}>
            {Math.round(loadProgress)}%
          </div>
        </div>
      </div>

      <ScanLines />
    </AbsoluteFill>
  );
};
