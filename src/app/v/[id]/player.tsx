"use client";

import {
  MediaControlBar,
  MediaController,
  MediaFullscreenButton,
  MediaMuteButton,
  MediaPlaybackRateButton,
  MediaPlayButton,
  MediaTimeDisplay,
  MediaTimeRange,
  MediaVolumeRange,
} from "media-chrome/react";

type Props = { title: string; src: string; poster: string; width: number; height: number };

/** The Share Page player: media-chrome controls around a plain <video>, so its src and poster are in the server HTML. */
export function Player({ title, src, poster, width, height }: Props) {
  return (
    <MediaController
      className="block w-full overflow-hidden rounded-[0.5rem] bg-black"
      style={{ "--media-primary-color": "white", "--media-range-bar-color": "var(--primary)" } as React.CSSProperties}
    >
      <video
        slot="media"
        playsInline
        preload="metadata"
        poster={poster}
        src={src}
        width={width}
        height={height}
        aria-label={title}
        tabIndex={-1} // media-chrome sets this before hydration; the controls take keyboard focus instead
        // Keeps the Video's own shape and fits a vertical one on screen.
        className="block h-auto max-h-[80vh] w-full object-contain"
      />
      <MediaControlBar className="w-full">
        <MediaPlayButton />
        <MediaMuteButton />
        <MediaVolumeRange />
        <MediaTimeRange className="flex-1" />
        <MediaTimeDisplay showDuration />
        <MediaPlaybackRateButton />
        <MediaFullscreenButton />
      </MediaControlBar>
    </MediaController>
  );
}
