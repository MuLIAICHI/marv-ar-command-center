import React from "react";
import { useCurrentFrame, interpolate } from "remotion";
import { COLORS, FONTS } from "../lib/colors";

interface CalloutProps {
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  delay?: number;
  direction?: "left" | "right";
  color?: string;
}

export const Callout: React.FC<CalloutProps> = ({
  label,
  sublabel,
  x,
  y,
  delay = 0,
  direction = "right",
  color = COLORS.accent,
}) => {
  const frame = useCurrentFrame();
  const local = Math.max(0, frame - delay);

  const opacity = interpolate(local, [0, 15], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const lineWidth = interpolate(local, [0, 25], [0, 80], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const textX = interpolate(local, [5, 25], [direction === "right" ? 16 : -16, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        opacity,
        display: "flex",
        alignItems: "center",
        flexDirection: direction === "right" ? "row" : "row-reverse",
      }}
    >
      {/* Connecting line */}
      <div
        style={{
          width: lineWidth,
          height: 1,
          background: `linear-gradient(${direction === "right" ? "90deg" : "270deg"}, ${color}, transparent)`,
          flexShrink: 0,
        }}
      />
      {/* Label */}
      <div
        style={{
          transform: `translateX(${textX}px)`,
          borderLeft: direction === "right" ? `2px solid ${color}` : "none",
          borderRight: direction === "left" ? `2px solid ${color}` : "none",
          paddingLeft: direction === "right" ? 12 : 0,
          paddingRight: direction === "left" ? 12 : 0,
        }}
      >
        <div
          style={{
            color,
            fontFamily: FONTS.mono,
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: 2,
            textTransform: "uppercase",
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </div>
        {sublabel && (
          <div
            style={{
              color: COLORS.textMuted,
              fontFamily: FONTS.mono,
              fontSize: 11,
              marginTop: 3,
              letterSpacing: 1,
              whiteSpace: "nowrap",
            }}
          >
            {sublabel}
          </div>
        )}
      </div>
    </div>
  );
};
