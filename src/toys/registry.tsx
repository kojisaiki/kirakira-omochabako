import type { ReactNode } from 'react';
import { AiueoCardIcon, PianoCardIcon, PrincessCardIcon } from '../components/ToyIcons';
import type { ToyId } from '../core/types';

export interface ToyDefinition {
  id: ToyId;
  title: string;
  subtitle: string;
  cardBg: string;
  featured?: boolean;
  renderIcon: () => ReactNode;
}

export const TOY_REGISTRY: ToyDefinition[] = [
  {
    id: 'aiueo',
    title: 'あいうえお',
    subtitle: 'おとあそび',
    cardBg: 'linear-gradient(180deg, #ffd1e8 0%, #ff9ec9 100%)',
    renderIcon: () => <AiueoCardIcon />,
  },
  {
    id: 'platformer',
    title: 'プリンセス じゃんぷ',
    subtitle: 'ほうせきあつめ',
    cardBg: 'linear-gradient(180deg, #f8d4ff 0%, #e49df7 100%)',
    featured: true,
    renderIcon: () => <PrincessCardIcon />,
  },
  {
    id: 'piano',
    title: 'まほうの ピアノ',
    subtitle: 'キラキラおんがく',
    cardBg: 'linear-gradient(180deg, #e5d4ff 0%, #bda1ff 100%)',
    renderIcon: () => <PianoCardIcon />,
  },
];
