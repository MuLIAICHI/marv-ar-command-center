import React from "react";
import { useCurrentFrame, interpolate } from "remotion";
import { COLORS, FONTS } from "../lib/colors";

interface NodeDef {
  id: number;
  x: number;
  y: number;
  r: number;
  label: string;
  color: string;
  delay: number;
}

const NODES: NodeDef[] = [
  { id: 0, x: 420, y: 300, r: 44, label: "📁 SaaS", color: COLORS.accent, delay: 0 },
  { id: 1, x: 620, y: 170, r: 32, label: "✓ Tasks", color: COLORS.green, delay: 8 },
  { id: 2, x: 660, y: 400, r: 36, label: "💡 Ideas", color: COLORS.purple, delay: 12 },
  { id: 3, x: 210, y: 380, r: 40, label: "📂 Projects", color: COLORS.accent, delay: 5 },
  { id: 4, x: 110, y: 255, r: 28, label: "🔬 Research", color: COLORS.purpleLight, delay: 18 },
  { id: 5, x: 750, y: 285, r: 30, label: "💻 Code", color: COLORS.green, delay: 22 },
  { id: 6, x: 500, y: 470, r: 26, label: "📝 Notes", color: COLORS.purpleLight, delay: 26 },
  { id: 7, x: 320, y: 155, r: 24, label: "🎯 Goals", color: COLORS.accent, delay: 30 },
];

const EDGES: [number, number][] = [
  [0, 1], [0, 2], [0, 3], [3, 4], [1, 5], [2, 6], [0, 6], [0, 7], [3, 7],
];

interface GraphNodesProps {
  width?: number;
  height?: number;
}

export const GraphNodes: React.FC<GraphNodesProps> = ({ width = 880, height = 640 }) => {
  const frame = useCurrentFrame();

  return (
    <svg width={width} height={height} style={{ overflow: "visible" }}>
      <defs>
        {NODES.map((n) => (
          <radialGradient key={n.id} id={`gn-grad-${n.id}`} cx="40%" cy="35%" r="60%">
            <stop offset="0%" stopColor={n.color} stopOpacity={0.9} />
            <stop offset="100%" stopColor={n.color} stopOpacity={0.08} />
          </radialGradient>
        ))}
        <filter id="gn-glow">
          <feGaussianBlur stdDeviation="5" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Edges */}
      {EDGES.map(([a, b], i) => {
        const na = NODES[a];
        const nb = NODES[b];
        const edgeDelay = Math.max(na.delay, nb.delay) + 5;
        const opacity = interpolate(frame - edgeDelay, [0, 20], [0, 0.35], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const naFloat = Math.sin(frame * 0.04 + na.id) * 5;
        const nbFloat = Math.sin(frame * 0.04 + nb.id) * 5;
        return (
          <line
            key={i}
            x1={na.x}
            y1={na.y + naFloat}
            x2={nb.x}
            y2={nb.y + nbFloat}
            stroke={COLORS.accent}
            strokeWidth={1}
            opacity={opacity}
            strokeDasharray="5 5"
          />
        );
      })}

      {/* Nodes */}
      {NODES.map((n) => {
        const appear = interpolate(frame - n.delay, [0, 20], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const floatY = Math.sin(frame * 0.04 + n.id * 1.2) * 6;
        const pulse = 1 + Math.sin(frame * 0.06 + n.id) * 0.04;

        return (
          <g
            key={n.id}
            transform={`translate(${n.x}, ${n.y + floatY}) scale(${appear * pulse})`}
            filter="url(#gn-glow)"
          >
            {/* Outer orbit ring */}
            <circle
              r={n.r + 10}
              fill="none"
              stroke={n.color}
              strokeWidth={0.5}
              strokeOpacity={0.3}
              strokeDasharray="3 6"
            />
            {/* Node body */}
            <circle
              r={n.r}
              fill={`url(#gn-grad-${n.id})`}
              stroke={n.color}
              strokeWidth={1.5}
              strokeOpacity={0.8}
            />
            {/* Label */}
            <text
              y={n.r + 20}
              textAnchor="middle"
              fill={COLORS.text}
              fontSize={11}
              fontFamily={FONTS.mono}
              opacity={appear}
            >
              {n.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
