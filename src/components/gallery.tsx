"use client";

import { useState } from "react";

export function Gallery({ images, title }: { images: string[]; title: string }) {
  const [active, setActive] = useState(0);
  return (
    <div className="flex flex-col-reverse gap-4 self-start sm:flex-row sm:items-start">
      {images.length > 1 && (
        <div className="flex gap-3 overflow-x-auto sm:flex-col">
          {images.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show image ${i + 1}`}
              className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-white ${i === active ? "border-brand-600" : "border-transparent ring-1 ring-slate-200"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
      <div className="flex-1 overflow-hidden rounded-3xl border border-slate-200 bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[active]} alt={title} className="aspect-square w-full object-cover" />
      </div>
    </div>
  );
}
