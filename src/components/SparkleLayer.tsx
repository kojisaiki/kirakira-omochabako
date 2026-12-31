import { useEffect, useState } from 'react';

interface SparkleItem {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  symbol: string;
  color: string;
  size: number;
}

const SYMBOLS = ['✦', '★', '♥', '✧', '✿'];
let nextSparkleId = 1;

export function SparkleLayer() {
  const [items, setItems] = useState<SparkleItem[]>([]);

  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      const style = getComputedStyle(document.documentElement);
      const colors = [
        style.getPropertyValue('--sparkle-1').trim() || '#ffe66d',
        style.getPropertyValue('--sparkle-2').trim() || '#ff85c0',
        style.getPropertyValue('--sparkle-3').trim() || '#c4b5fd',
        '#ffffff',
      ];

      const count = 6;
      const batch: SparkleItem[] = [];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const dist = 26 + Math.random() * 34;
        batch.push({
          id: nextSparkleId++,
          x: e.clientX,
          y: e.clientY,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - 10,
          symbol: SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
          color: colors[i % colors.length],
          size: 14 + Math.floor(Math.random() * 12),
        });
      }

      setItems((prev) => [...prev.slice(-24), ...batch]);
      window.setTimeout(() => {
        const ids = new Set(batch.map((b) => b.id));
        setItems((prev) => prev.filter((item) => !ids.has(item.id)));
      }, 720);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  return (
    <div className="sparkle-layer" aria-hidden="true">
      {items.map((item) => (
        <span
          key={item.id}
          className="sparkle-particle"
          style={
            {
              left: `${item.x}px`,
              top: `${item.y}px`,
              color: item.color,
              fontSize: `${item.size}px`,
              '--dx': `${item.dx}px`,
              '--dy': `${item.dy}px`,
              textShadow: '0 0 8px rgba(255,255,255,0.9)',
            } as React.CSSProperties
          }
        >
          {item.symbol}
        </span>
      ))}
    </div>
  );
}
