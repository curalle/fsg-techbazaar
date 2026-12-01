"use client";

import { useRef, useState } from "react";
import { Camera, Loader2 } from "lucide-react";

/** Shrinks a photo to at most 1600px on the long side (JPEG) so phone photos upload quickly. */
async function shrink(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", 0.85));
}

export function ImageUploadButton({ onUploaded, label = "Upload photo", multiple = true }: { onUploaded: (url: string) => void; label?: string; multiple?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handle(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError("");
    for (const file of Array.from(files).slice(0, 8)) {
      const body = new FormData();
      body.append("file", new File([await shrink(file)], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }));
      const res = await fetch("/api/upload", { method: "POST", body });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.url) onUploaded(json.url);
      else {
        setError(json.error ?? "Upload failed");
        break;
      }
    }
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  return (
    <div>
      <input ref={input} type="file" accept="image/*" multiple={multiple} className="hidden" onChange={(e) => handle(e.target.files)} />
      <button type="button" disabled={busy} onClick={() => input.current?.click()} className="btn-secondary">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />} {busy ? "Uploading…" : label}
      </button>
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
