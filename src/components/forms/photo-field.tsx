"use client";

import { useState } from "react";
import { ImageIcon, X } from "lucide-react";
import { ImageUploadButton } from "@/components/image-upload-button";

/** One optional photo: upload from the phone (when storage is set up) or paste a link. */
export function PhotoField({ name, initial, uploadsEnabled, label = "Photo (optional)" }: { name: string; initial?: string | null; uploadsEnabled: boolean; label?: string }) {
  const [url, setUrl] = useState(initial ?? "");
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-start gap-3">
        <div className="relative grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-100 text-slate-400 ring-1 ring-slate-200">
          {url ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-full w-full object-cover" />
              <button type="button" onClick={() => setUrl("")} aria-label="Remove photo" className="absolute right-1 top-1 rounded-full bg-white/90 p-0.5 text-slate-700 shadow hover:bg-white">
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <ImageIcon className="h-6 w-6" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          {uploadsEnabled && <ImageUploadButton multiple={false} label="Upload from phone" onUploaded={setUrl} />}
          <input name={name} value={url} onChange={(e) => setUrl(e.target.value)} className="input" placeholder="…or paste an image link (https://)" inputMode="url" />
        </div>
      </div>
    </div>
  );
}
