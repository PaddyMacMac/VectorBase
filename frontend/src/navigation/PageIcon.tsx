import {
  LayoutGrid,
  Bot,
  Orbit,
  BookOpen,
  House,
  Settings2,
} from "lucide-react";
const icons = [LayoutGrid, Bot, Orbit, BookOpen, House, Settings2];
export function PageIcon({ view }: { view: number }) {
  const Icon = icons[view];
  return <Icon aria-hidden="true" />;
}
