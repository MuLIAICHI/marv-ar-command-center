import React from "react";
import { Composition } from "remotion";
import { MarvVideo, VIDEO_FPS, VIDEO_DURATION_IN_FRAMES } from "./MarvVideo";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="MarvDemo"
      component={MarvVideo}
      durationInFrames={VIDEO_DURATION_IN_FRAMES}
      fps={VIDEO_FPS}
      width={1920}
      height={1080}
    />
  );
};
