"use client";

import * as React from "react";
import { useClientLayoutEffect } from "../../lib/use-client-layout-effect";

/* The picture in an avatar, with the letters that stand until it has loaded. It is a file of its own so
   that an avatar with no picture stays plain markup, which a server component can draw. */

export interface AvatarPictureProps {
  src: string;
  alt?: string;
  letters: string;
}

export function AvatarPicture({ src, alt, letters }: AvatarPictureProps) {
  // Which picture has loaded, and not only that one has: with a new `src` the letters stand again.
  const [loaded, setLoaded] = React.useState<string>();
  // Before the browser draws, so that a picture it already has is there from the first frame.
  useClientLayoutEffect(() => {
    const image = new Image();
    const done = () => setLoaded(src);
    image.addEventListener("load", done);
    image.src = src;
    // A picture that failed is complete too, and has no width.
    if (image.complete && image.naturalWidth > 0) done();
    return () => image.removeEventListener("load", done);
  }, [src]);

  if (loaded === src) return <img src={src} alt={alt ?? letters} className="size-full object-cover" />;
  // The letters stand for the picture, so they carry its name. An empty `alt` says that there is nothing to read.
  if (alt === "") return <span aria-hidden>{letters}</span>;
  return alt === undefined ? (
    <span>{letters}</span>
  ) : (
    <span role="img" aria-label={alt}>
      {letters}
    </span>
  );
}
