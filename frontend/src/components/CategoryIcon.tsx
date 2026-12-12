import { Drama, Mic2, Music, Ticket, Trophy } from 'lucide-react';

export function CategoryIcon({ category, size = 14 }: { category: string; size?: number }) {
  const normalized = category.toLowerCase();
  if (normalized === 'concert') return <Music size={size} strokeWidth={1.75} />;
  if (normalized === 'conference') return <Mic2 size={size} strokeWidth={1.75} />;
  if (normalized === 'sports') return <Trophy size={size} strokeWidth={1.75} />;
  if (normalized === 'theatre') return <Drama size={size} strokeWidth={1.75} />;
  return <Ticket size={size} strokeWidth={1.75} />;
}
