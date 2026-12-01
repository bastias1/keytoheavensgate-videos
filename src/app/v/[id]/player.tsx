"use client";

import "@videojs/react/video/skin.css";
import { Video, VideoPlayer, VideoSkin } from "@videojs/react/video";

type Props = { title: string; src: string; poster: string; width: number; height: number };

/** The Share Page player: Video.js's default skin (play/pause, volume, timebar, speed, fullscreen). */
export function Player({ title, src, poster, width, height }: Props) {
  return (
    <VideoPlayer poster={poster}>
      <VideoSkin
        // Keeps the Video's own shape and fits a vertical one on screen.
        className="mx-auto max-h-[80vh] max-w-full"
        style={
          {
            aspectRatio: `${width} / ${height}`,
            "--media-border-radius": "0.5rem",
            "--media-accent-color": "var(--primary)",
            "--media-accent-text-color": "var(--primary-foreground)",
            "--media-object-fit": "contain",
          } as React.CSSProperties
        }
      >
        <Video src={src} poster={poster} playsInline preload="metadata" aria-label={title} />
      </VideoSkin>
    </VideoPlayer>
  );
}
