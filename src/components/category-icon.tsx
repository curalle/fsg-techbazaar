import { Camera, Gamepad2, Headphones, Laptop, Plug, Smartphone, Tablet, Watch, Package, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  smartphone: Smartphone,
  laptop: Laptop,
  headphones: Headphones,
  watch: Watch,
  camera: Camera,
  gamepad: Gamepad2,
  tablet: Tablet,
  plug: Plug,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Package;
  return <Icon className={className} />;
}
