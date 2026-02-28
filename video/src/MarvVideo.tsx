import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { Intro } from "./scenes/Intro";
import { Concept } from "./scenes/Concept";
import { GraphScene } from "./scenes/GraphScene";
import { HandTracking } from "./scenes/HandTracking";
import { GeminiScene } from "./scenes/GeminiScene";
import { TechStack } from "./scenes/TechStack";
import { Outro } from "./scenes/Outro";

export const VIDEO_FPS = 30;

//  Scene         Start   End    Duration
//  ─────────────────────────────────────
//  Intro         0s      4s     120f
//  Concept       4s      11s    210f
//  GraphScene    11s     21s    300f
//  HandTracking  21s     29s    240f
//  GeminiScene   29s     38s    270f
//  TechStack     38s     45s    210f
//  Outro         45s     50s    150f
//  ─────────────────────────────────────
//  Total                 50s    1500f

export const VIDEO_DURATION_IN_FRAMES = 1500;

export const MarvVideo: React.FC = () => {
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={120}>
        <Intro />
      </Sequence>
      <Sequence from={120} durationInFrames={210}>
        <Concept />
      </Sequence>
      <Sequence from={330} durationInFrames={300}>
        <GraphScene />
      </Sequence>
      <Sequence from={630} durationInFrames={240}>
        <HandTracking />
      </Sequence>
      <Sequence from={870} durationInFrames={270}>
        <GeminiScene />
      </Sequence>
      <Sequence from={1140} durationInFrames={210}>
        <TechStack />
      </Sequence>
      <Sequence from={1350} durationInFrames={150}>
        <Outro />
      </Sequence>
    </AbsoluteFill>
  );
};
