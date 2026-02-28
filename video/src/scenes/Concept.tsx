import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate } from "remotion";
import { COLORS, FONTS } from "../lib/colors";
import { ScanLines } from "../components/ScanLines";
import { GraphNodes } from "../components/GraphNodes";

const FEATURES = [
  {
    icon: "🧠",
    title: "AR Knowledge Graph",
    desc: "Force-directed network of your vault overlaid on webcam",
  },
  {
    icon: "👆",
    title: "Hand Tracking Gestures",
    desc: "Point to explore, pinch to grab & drag nodes in space",
  },
  {
    icon: "🎙️",
    title: "Gemini Live AI (Marv)",
    desc: "Speak to Marv — it sees what you point at and responds",
  },
  {
    icon: "🔗",
    title: "Live Vault Sync",
    desc: "Reads your Obsidian vault files, folders, and tasks in real-time",
  },
];

export const Concept: React.FC = () => {
  const frame = useCurrentFrame();

  const headerOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const headerX = interpolate(frame, [0, 22], [-50, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const graphOpacity = interpolate(frame, [30, 60], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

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

      {/* Vertical divider */}
      <div
        style={{
          position: "absolute",
          left: 880,
          top: 80,
          bottom: 80,
          width: 1,
          background: `linear-gradient(180deg, transparent, ${COLORS.accent}44, transparent)`,
          opacity: interpolate(frame, [15, 35], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />

      {/* Left panel */}
      <div
        style={{
          position: "absolute",
          left: 120,
          top: 0,
          bottom: 0,
          width: 720,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 40,
        }}
      >
        {/* Section tag */}
        <div
          style={{
            color: COLORS.accent,
            fontFamily: FONTS.mono,
            fontSize: 13,
            letterSpacing: 6,
            opacity: headerOpacity,
            transform: `translateX(${headerX}px)`,
          }}
        >
          WHAT IS MARV?
        </div>

        {/* Headline */}
        <div
          style={{
            fontFamily: FONTS.mono,
            fontSize: 54,
            fontWeight: 700,
            lineHeight: 1.2,
            opacity: headerOpacity,
            transform: `translateX(${headerX}px)`,
          }}
        >
          <span style={{ color: COLORS.text }}>Your Obsidian Vault,</span>
          <br />
          <span style={{ color: COLORS.accent }}>in Augmented Reality</span>
        </div>

        {/* Feature list */}
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {FEATURES.map((feat, i) => {
            const delay = 25 + i * 18;
            const opacity = interpolate(frame - delay, [0, 18], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            const x = interpolate(frame - delay, [0, 18], [-36, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });

            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  gap: 20,
                  alignItems: "flex-start",
                  opacity,
                  transform: `translateX(${x}px)`,
                }}
              >
                <span style={{ fontSize: 30, lineHeight: 1, marginTop: 2 }}>{feat.icon}</span>
                <div>
                  <div
                    style={{
                      color: COLORS.accent,
                      fontFamily: FONTS.mono,
                      fontSize: 16,
                      fontWeight: 700,
                      letterSpacing: 1,
                    }}
                  >
                    {feat.title}
                  </div>
                  <div
                    style={{
                      color: COLORS.textMuted,
                      fontFamily: FONTS.mono,
                      fontSize: 13,
                      marginTop: 4,
                      lineHeight: 1.5,
                    }}
                  >
                    {feat.desc}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right panel: animated graph */}
      <div
        style={{
          position: "absolute",
          right: 40,
          top: "50%",
          transform: "translateY(-50%)",
          opacity: graphOpacity,
        }}
      >
        <GraphNodes width={880} height={640} />
      </div>

      <ScanLines opacity={0.02} />
    </AbsoluteFill>
  );
};
