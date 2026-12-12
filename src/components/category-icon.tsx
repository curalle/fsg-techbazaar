import {
  BookOpen, CalendarClock, Camera, Gamepad2, Gift, Headphones, House, Laptop, Package, Plug, Shirt, Smartphone, Sparkles, Tablet, UtensilsCrossed, Watch,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  smartphone: Smartphone,
  laptop: Laptop,
  headphones: Headphones,
  watch: Watch,
  camera: Camera,
  gamepad: Gamepad2,
  tablet: Tablet,
  plug: Plug,
  sparkles: Sparkles,
  home: House,
  utensils: UtensilsCrossed,
  shirt: Shirt,
  book: BookOpen,
  gift: Gift,
  calendar: CalendarClock,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Package;
  return <Icon className={className} />;
}
