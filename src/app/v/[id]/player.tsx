"use client";

import { Video, VideoPlayer } from "@videojs/react/video";
import { VideoSkin } from "@/components/videojs/video/skin";

type Props = { title: string; src: string; poster: string; width: number; height: number };

/** The Share Page player: Video.js's default skin, kept as source in components/videojs and themed in globals.css. */
export function Player({ title, src, poster, width, height }: Props) {
  return (
    <VideoPlayer poster={poster}>
      <VideoSkin
        // Keeps the Video's own shape and fits a vertical one on screen.
        className="mx-auto max-h-[80vh] max-w-full"
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        <Video src={src} poster={poster} playsInline preload="metadata" aria-label={title} />
      </VideoSkin>
    </VideoPlayer>
  );
}
