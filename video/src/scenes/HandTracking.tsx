import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";
import { COLORS, FONTS } from "../lib/colors";
import { ScanLines } from "../components/ScanLines";
import { Callout } from "../components/Callout";

// Drop your screen recording at video/public/hand-demo.mp4 and swap the
// placeholder below with a <Video> component.

const HandCursor: React.FC<{ x: number; y: number; isPinching: boolean }> = ({
  x,
  y,
  isPinching,
}) => {
  const size = isPinching ? 12 : 18;
  return (
    <div
      style={{
        position: "absolute",
        left: x - size,
        top: y - size,
        width: size * 2,
        height: size * 2,
        borderRadius: "50%",
        border: `2px solid ${COLORS.accent}`,
        background: isPinching ? `${COLORS.accent}55` : "transparent",
        boxShadow: `0 0 20px ${COLORS.accent}, 0 0 40px ${COLORS.accentGlow}`,
        transition: "all 0.1s",
      }}
    >
      {/* Inner dot */}
      <div
        style={{
          position: "absolute",
          inset: "30%",
          borderRadius: "50%",
          background: COLORS.accent,
        }}
      />
    </div>
  );
};

const GestureCard: React.FC<{
  icon: string;
  title: string;
  desc: string;
  delay: number;
  active: boolean;
}> = ({ icon, title, desc, delay, active }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const sp = spring({ frame: Math.max(0, frame - delay), fps, config: { damping: 14, stiffness: 80 } });

  return (
    <div
      style={{
        transform: `scale(${sp})`,
        background: active ? `${COLORS.accent}18` : `${COLORS.bgSecondary}cc`,
        border: `1px solid ${active ? COLORS.accent : COLORS.border}`,
        borderRadius: 12,
        padding: "24px 32px",
        display: "flex",
        gap: 20,
        alignItems: "flex-start",
        width: 380,
        boxShadow: active ? `0 0 30px ${COLORS.accentGlow}` : "none",
        transition: "all 0.3s",
      }}
    >
      <span style={{ fontSize: 40 }}>{icon}</span>
      <div>
        <div style={{ color: active ? COLORS.accent : COLORS.text, fontFamily: FONTS.mono, fontSize: 18, fontWeight: 700 }}>
          {title}
        </div>
        <div style={{ color: COLORS.textMuted, fontFamily: FONTS.mono, fontSize: 13, marginTop: 6, lineHeight: 1.5 }}>
          {desc}
        </div>
      </div>
    </div>
  );
};

export const HandTracking: React.FC = () => {
  const frame = useCurrentFrame();

  // Cursor path: moves around, pinches between frames 80-130
  const cursorX = 450 + Math.sin(frame * 0.04) * 120 + Math.sin(frame * 0.07) * 40;
  const cursorY = 280 + Math.cos(frame * 0.035) * 80 + Math.cos(frame * 0.06) * 30;
  const isPinching = frame > 80 && frame < 140;

  const titleOpacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const frameOpacity = interpolate(frame, [10, 35], [0, 1], {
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

      {/* Title */}
      <div
        style={{
          position: "absolute",
          top: 64,
          left: 0,
          right: 0,
          textAlign: "center",
          opacity: titleOpacity,
        }}
      >
        <div style={{ color: COLORS.accent, fontFamily: FONTS.mono, fontSize: 12, letterSpacing: 8, marginBottom: 8 }}>
          FEATURE 02
        </div>
        <div style={{ color: COLORS.text, fontFamily: FONTS.mono, fontSize: 40, fontWeight: 700, letterSpacing: 2 }}>
          Hand Tracking & Gestures
        </div>
      </div>

      {/* Main layout */}
      <AbsoluteFill
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 80,
          paddingTop: 60,
        }}
      >
        {/* Webcam mock */}
        <div
          style={{
            width: 860,
            height: 580,
            borderRadius: 16,
            border: `1px solid ${COLORS.accent}44`,
            background: "radial-gradient(ellipse at 60% 50%, #0d0d25 0%, #060610 100%)",
            position: "relative",
            overflow: "hidden",
            boxShadow: `0 0 60px ${COLORS.accentGlow}`,
            opacity: frameOpacity,
          }}
        >
          {/* Skeleton grid of hand landmark dots */}
          {Array.from({ length: 21 }).map((_, i) => {
            const angle = (i / 21) * Math.PI * 2;
            const r = 20 + (i % 5) * 15;
            const lx = cursorX + Math.cos(angle + frame * 0.01) * r * 0.3;
            const ly = cursorY + Math.sin(angle + frame * 0.01) * r * 0.2;
            const dotOpacity = interpolate(frame, [40, 60], [0, 0.6], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: lx,
                  top: ly,
                  width: 4,
                  height: 4,
                  borderRadius: "50%",
                  background: COLORS.green,
                  opacity: dotOpacity,
                  boxShadow: `0 0 6px ${COLORS.green}`,
                }}
              />
            );
          })}

          {/* Hand cursor */}
          <HandCursor x={cursorX} y={cursorY} isPinching={isPinching} />

          {/* Corner brackets */}
          <div style={{ position: "absolute", top: 16, left: 16, width: 28, height: 28, borderTop: `2px solid ${COLORS.accent}`, borderLeft: `2px solid ${COLORS.accent}` }} />
          <div style={{ position: "absolute", top: 16, right: 16, width: 28, height: 28, borderTop: `2px solid ${COLORS.accent}`, borderRight: `2px solid ${COLORS.accent}` }} />
          <div style={{ position: "absolute", bottom: 16, left: 16, width: 28, height: 28, borderBottom: `2px solid ${COLORS.accent}`, borderLeft: `2px solid ${COLORS.accent}` }} />
          <div style={{ position: "absolute", bottom: 16, right: 16, width: 28, height: 28, borderBottom: `2px solid ${COLORS.accent}`, borderRight: `2px solid ${COLORS.accent}` }} />
        </div>

        {/* Gesture cards */}
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <GestureCard
            icon="👆"
            title="Point to Explore"
            desc="Hover index finger over a folder cluster for ~1s. Marv auto-reads and analyzes its contents."
            delay={40}
            active={!isPinching && frame > 40}
          />
          <GestureCard
            icon="🤏"
            title="Pinch to Grab"
            desc="Pinch thumb + index to grab any graph node. Drag it through your physical space."
            delay={70}
            active={isPinching}
          />
          <GestureCard
            icon="🖐️"
            title="21-point Skeleton"
            desc="MediaPipe tracks all 21 hand landmarks at 60fps. Sub-pixel accuracy, no hardware required."
            delay={100}
            active={false}
          />
        </div>
      </AbsoluteFill>

      {/* Callouts on webcam */}
      <Callout label="21 landmarks tracked" sublabel="MediaPipe Tasks Vision" x={120} y={360} delay={50} direction="right" />
      <Callout label="60fps real-time" sublabel="WebGL accelerated" x={120} y={440} delay={65} direction="right" />

      <ScanLines opacity={0.02} />
    </AbsoluteFill>
  );
};
