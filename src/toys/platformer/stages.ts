export type PlatformKind = 'ground' | 'cloud' | 'moving';
export type GemKind = 'diamond' | 'star' | 'heart';

export interface PlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
}

export interface TrampolineDef {
  x: number;
  y: number;
  w: number;
}

export interface GemDef {
  id: number;
  x: number;
  y: number;
  kind: GemKind;
}

export interface StageDef {
  id: number;
  name: string;
  emoji: string;
  width: number;
  spawn: { x: number; y: number };
  goalX: number;
  goalY: number;
  platforms: PlatformDef[];
  trampolines: TrampolineDef[];
  gems: GemDef[];
}

function makeGemArc(
  startId: number,
  startX: number,
  baseY: number,
  count: number,
  stepX: number,
  arcHeight: number
): GemDef[] {
  const kinds: GemKind[] = ['diamond', 'star', 'heart'];
  const list: GemDef[] = [];
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0.5;
    const parabola = 4 * t * (1 - t);
    list.push({
      id: startId + i,
      x: startX + i * stepX,
      y: baseY - parabola * arcHeight,
      kind: kinds[(startId + i) % kinds.length],
    });
  }
  return list;
}

export const STAGES: StageDef[] = [
  {
    id: 1,
    name: 'おはなばたけ',
    emoji: '🌸',
    width: 2400,
    spawn: { x: 110, y: 360 },
    goalX: 2150,
    goalY: 440,
    platforms: [
      { x: 0, y: 440, w: 2400, h: 160, kind: 'ground' },
      { x: 380, y: 345, w: 170, h: 30, kind: 'cloud' },
      { x: 640, y: 270, w: 170, h: 30, kind: 'cloud' },
      { x: 1060, y: 330, w: 190, h: 30, kind: 'cloud' },
      { x: 1360, y: 255, w: 190, h: 30, kind: 'cloud' },
      { x: 1680, y: 330, w: 180, h: 30, kind: 'cloud' },
    ],
    trampolines: [
      { x: 900, y: 418, w: 86 },
      { x: 1580, y: 418, w: 86 },
    ],
    gems: [
      ...makeGemArc(1, 210, 390, 3, 55, 45),
      ...makeGemArc(4, 415, 295, 3, 52, 20),
      ...makeGemArc(7, 675, 218, 3, 52, 25),
      ...makeGemArc(10, 910, 290, 4, 52, 85),
      ...makeGemArc(14, 1390, 200, 3, 56, 25),
      ...makeGemArc(17, 1720, 275, 3, 55, 30),
      ...makeGemArc(20, 1950, 385, 3, 50, 40),
    ],
  },
  {
    id: 2,
    name: 'にじの くも',
    emoji: '🌈',
    width: 2650,
    spawn: { x: 100, y: 360 },
    goalX: 2380,
    goalY: 420,
    platforms: [
      { x: 0, y: 440, w: 560, h: 160, kind: 'ground' },
      { x: 640, y: 370, w: 180, h: 32, kind: 'cloud' },
      { x: 900, y: 310, w: 190, h: 32, kind: 'cloud' },
      { x: 1170, y: 430, w: 460, h: 170, kind: 'ground' },
      { x: 1710, y: 350, w: 180, h: 32, kind: 'cloud' },
      { x: 1960, y: 280, w: 180, h: 32, kind: 'cloud' },
      { x: 2180, y: 420, w: 470, h: 180, kind: 'ground' },
    ],
    trampolines: [
      { x: 430, y: 418, w: 86 },
      { x: 1470, y: 408, w: 86 },
    ],
    gems: [
      ...makeGemArc(1, 220, 385, 3, 55, 40),
      ...makeGemArc(4, 520, 290, 4, 55, 75),
      ...makeGemArc(8, 935, 255, 3, 55, 25),
      ...makeGemArc(11, 1240, 370, 3, 55, 35),
      ...makeGemArc(14, 1550, 270, 4, 55, 80),
      ...makeGemArc(18, 1995, 220, 3, 55, 30),
      ...makeGemArc(21, 2210, 360, 3, 48, 35),
    ],
  },
  {
    id: 3,
    name: 'まほうの もり',
    emoji: '✨',
    width: 2850,
    spawn: { x: 100, y: 360 },
    goalX: 2580,
    goalY: 400,
    platforms: [
      { x: 0, y: 440, w: 500, h: 160, kind: 'ground' },
      { x: 600, y: 360, w: 175, h: 32, kind: 'moving', moveAxis: 'y', moveRange: 55, moveSpeed: 1.5 },
      { x: 870, y: 290, w: 190, h: 32, kind: 'cloud' },
      { x: 1150, y: 430, w: 420, h: 170, kind: 'ground' },
      { x: 1660, y: 340, w: 175, h: 32, kind: 'moving', moveAxis: 'x', moveRange: 75, moveSpeed: 1.3 },
      { x: 1980, y: 280, w: 185, h: 32, kind: 'cloud' },
      { x: 2220, y: 340, w: 150, h: 32, kind: 'cloud' },
      { x: 2390, y: 400, w: 460, h: 200, kind: 'ground' },
    ],
    trampolines: [
      { x: 370, y: 418, w: 86 },
      { x: 1410, y: 408, w: 86 },
    ],
    gems: [
      ...makeGemArc(1, 200, 385, 3, 52, 45),
      ...makeGemArc(4, 620, 260, 3, 55, 35),
      ...makeGemArc(7, 900, 235, 3, 55, 25),
      ...makeGemArc(10, 1200, 370, 3, 55, 40),
      ...makeGemArc(13, 1480, 260, 4, 55, 70),
      ...makeGemArc(17, 2010, 220, 3, 55, 28),
      ...makeGemArc(20, 2245, 280, 3, 52, 35),
      ...makeGemArc(23, 2430, 345, 3, 45, 30),
    ],
  },
  {
    id: 4,
    name: 'おしろの みち',
    emoji: '🏰',
    width: 3100,
    spawn: { x: 100, y: 360 },
    goalX: 2820,
    goalY: 380,
    platforms: [
      { x: 0, y: 440, w: 480, h: 160, kind: 'ground' },
      { x: 560, y: 360, w: 170, h: 32, kind: 'cloud' },
      { x: 810, y: 290, w: 170, h: 32, kind: 'moving', moveAxis: 'y', moveRange: 50, moveSpeed: 1.6 },
      { x: 1080, y: 430, w: 400, h: 170, kind: 'ground' },
      { x: 1570, y: 330, w: 180, h: 32, kind: 'moving', moveAxis: 'x', moveRange: 80, moveSpeed: 1.4 },
      { x: 1880, y: 260, w: 180, h: 32, kind: 'cloud' },
      { x: 2140, y: 420, w: 320, h: 180, kind: 'ground' },
      { x: 2520, y: 310, w: 150, h: 32, kind: 'cloud' },
      { x: 2640, y: 380, w: 460, h: 220, kind: 'ground' },
    ],
    trampolines: [
      { x: 350, y: 418, w: 86 },
      { x: 1340, y: 408, w: 86 },
      { x: 2330, y: 398, w: 86 },
    ],
    gems: [
      ...makeGemArc(1, 180, 385, 3, 52, 42),
      ...makeGemArc(4, 590, 305, 3, 50, 22),
      ...makeGemArc(7, 835, 215, 3, 52, 30),
      ...makeGemArc(10, 1140, 370, 3, 55, 35),
      ...makeGemArc(13, 1420, 250, 4, 58, 75),
      ...makeGemArc(17, 1910, 200, 3, 55, 28),
      ...makeGemArc(20, 2180, 360, 3, 50, 32),
      ...makeGemArc(23, 2410, 240, 4, 55, 75),
      ...makeGemArc(27, 2675, 325, 3, 45, 30),
    ],
  },
];
