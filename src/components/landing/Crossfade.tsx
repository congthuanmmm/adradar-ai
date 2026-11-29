"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export default function Crossfade({ images, interval = 3000 }: { images: { src: string; alt: string }[]; interval?: number }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % images.length), interval);
    return () => clearInterval(t);
  }, [images.length, interval]);
  return (
    <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-white/10 shadow-[0_30px_80px_-20px_rgba(124,107,255,0.35)]">
      {images.map((img, n) => (
        <Image
          key={img.src}
          src={img.src}
          alt={img.alt}
          fill
          sizes="(min-width: 768px) 45vw, 100vw"
          aria-hidden={n !== i}
          className={`object-cover transition-opacity duration-1000 ease-out ${n === i ? "opacity-100" : "opacity-0"}`}
        />
      ))}
      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
        {images.map((img, n) => (
          <button
            key={img.src}
            type="button"
            aria-label={`Show image ${n + 1}`}
            onClick={() => setI(n)}
            className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ${n === i ? "w-6 bg-cyan" : "w-1.5 bg-white/40"}`}
          />
        ))}
      </div>
    </div>
  );
}
