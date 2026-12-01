"use client";

import { ImageOff } from "lucide-react";
import { useState } from "react";

export default function Thumbnail({ src, className }: { src?: string | null; className: string }) {
  const [failedSrc, setFailedSrc] = useState<string>();

  if (!src || failedSrc === src) {
    return (
      <div className={`${className} grid min-h-12 place-items-center bg-zinc-100 text-zinc-500`} title="Preview unavailable">
        <ImageOff size={20} aria-hidden="true" />
        <span className="sr-only">Preview unavailable</span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={(img) => { if (img?.complete && !img.naturalWidth) setFailedSrc(src); }}
      src={src}
      alt=""
      className={`${className} object-cover`}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
    />
  );
}
