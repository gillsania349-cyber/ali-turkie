import { Boxes, ShoppingBag, Users } from 'lucide-react';
import type { World } from './site-chrome';

/** The icon of each marketplace: boxes (wholesale), bag (retail), people (social). */
export function WorldGlyph({ world, size = 18 }: { world: World; size?: number }) {
  const props = { size, strokeWidth: 2, 'aria-hidden': true as const };
  if (world === 'p') return <ShoppingBag {...props} />;
  if (world === 's') return <Users {...props} />;
  return <Boxes {...props} />;
}
