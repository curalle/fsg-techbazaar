import type { PostKind } from "@prisma/client";

export const POST_KINDS: { kind: PostKind; label: string; plural: string; style: string; adminOnly?: boolean }[] = [
  { kind: "AD", label: "Ad", plural: "Ads", style: "bg-accent-100 text-accent-700" },
  { kind: "DISCUSSION", label: "Discussion", plural: "Discussions", style: "bg-sky-100 text-sky-800" },
  { kind: "EVENT", label: "Event", plural: "Events", style: "bg-violet-100 text-violet-800" },
  { kind: "LOST_FOUND", label: "Lost & found", plural: "Lost & found", style: "bg-amber-100 text-amber-800" },
  { kind: "NOTICE", label: "Official notice", plural: "Notices", style: "bg-brand-600 text-white", adminOnly: true },
];

export const kindInfo = (k: PostKind) => POST_KINDS.find((p) => p.kind === k)!;
