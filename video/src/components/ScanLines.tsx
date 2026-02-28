import React from "react";
import { useCurrentFrame } from "remotion";

interface ScanLinesProps {
  opacity?: number;
}

export const ScanLines: React.FC<ScanLinesProps> = ({ opacity = 0.03 }) => {
  const frame = useCurrentFrame();
  const scanY = (frame * 4) % 1080;

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 100 }}>
      {/* Static CRT scanline grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,0,0,0.12) 3px, rgba(0,0,0,0.12) 4px)",
          opacity,
        }}
      />
      {/* Moving highlight sweep */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: scanY,
          height: 3,
          background: "linear-gradient(90deg, transparent, rgba(0,229,255,0.2), transparent)",
        }}
      />
    </div>
  );
};
