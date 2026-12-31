import { useCallback, useEffect, useRef, useState } from 'react';
import { HomeButton } from '../../components/HomeButton';
import { soundEngine } from '../../core/audio';
import { THEMES } from '../../core/themes';
import type { StageProgress, ThemeId } from '../../core/types';
import { STAGES, type PlatformDef, type StageDef } from './stages';
import './PlatformerToy.css';

interface PlatformerToyProps {
  themeId: ThemeId;
  progress: Record<number, StageProgress>;
  onStageClear: (stageId: number, gemsCollected: number, totalGems: number) => void;
  onRequestExit: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  kind: 'star' | 'heart' | 'circle';
}

interface RuntimePlatform extends PlatformDef {
  curX: number;
  curY: number;
  prevX: number;
  prevY: number;
}

interface GameState {
  stage: StageDef;
  px: number;
  py: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  onGround: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpsLeft: number;
  safeX: number;
  safeY: number;
  bubbleTimer: number;
  bubbleStartX: number;
  bubbleStartY: number;
  cameraX: number;
  time: number;
  walkPhase: number;
  cleared: boolean;
  gemCombo: number;
  gemComboTimer: number;
  collectedGems: Set<number>;
  platforms: RuntimePlatform[];
  trampolineSquash: number[];
  particles: Particle[];
}

const WORLD_HEIGHT = 600;
const PLAYER_W = 44;
const PLAYER_H = 58;
const MOVE_SPEED = 290;
const GRAVITY = 1320;
const JUMP_VELOCITY = -565;
const DOUBLE_JUMP_VELOCITY = -515;
const TRAMPOLINE_VELOCITY = -790;

// ComfyUI chibi princess sprites (relative paths for GitHub Pages subpath hosting)
type PrincessSpriteKey = 'idle' | 'jump' | 'happy';
const PRINCESS_SPRITE_SRCS: Record<PrincessSpriteKey, string> = {
  idle: './sprites/princess-idle.png',
  jump: './sprites/princess-jump.png',
  happy: './sprites/princess-happy.png',
};
const SPRITE_SIZE = 92;
// Transparent padding below her feet in the source art; nudges her down so she rests on platforms.
const SPRITE_FOOT_OFFSET = 5;

function createGameState(stage: StageDef): GameState {
  return {
    stage,
    px: stage.spawn.x,
    py: stage.spawn.y,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    jumpsLeft: 2,
    safeX: stage.spawn.x,
    safeY: stage.spawn.y,
    bubbleTimer: 0,
    bubbleStartX: stage.spawn.x,
    bubbleStartY: stage.spawn.y,
    cameraX: 0,
    time: 0,
    walkPhase: 0,
    cleared: false,
    gemCombo: 0,
    gemComboTimer: 0,
    collectedGems: new Set<number>(),
    platforms: stage.platforms.map((p) => ({
      ...p,
      curX: p.x,
      curY: p.y,
      prevX: p.x,
      prevY: p.y,
    })),
    trampolineSquash: stage.trampolines.map(() => 0),
    particles: [],
  };
}

function drawStarShape(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const angle = (Math.PI * i) / 5 - Math.PI / 2;
    const x = cx + Math.cos(angle) * rad;
    const y = cy + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHeartShape(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.75);
  ctx.bezierCurveTo(cx - r * 1.2, cy + r * 0.1, cx - r * 1.1, cy - r * 0.9, cx, cy - r * 0.35);
  ctx.bezierCurveTo(cx + r * 1.1, cy - r * 0.9, cx + r * 1.2, cy + r * 0.1, cx, cy + r * 0.75);
  ctx.fill();
  ctx.restore();
}

function drawDiamondShape(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.95, cy - r * 0.15);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r * 0.95, cy - r * 0.15);
  ctx.closePath();
  const grad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  grad.addColorStop(0, '#ffd1ec');
  grad.addColorStop(0.5, '#ff77be');
  grad.addColorStop(1, '#c084fc');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

export function PlatformerToy({
  themeId,
  progress,
  onStageClear,
  onRequestExit,
}: PlatformerToyProps) {
  const [stageIndex, setStageIndex] = useState(0);
  const [gemCount, setGemCount] = useState(0);
  const [showStageModal, setShowStageModal] = useState(false);
  const [clearInfo, setClearInfo] = useState<{ gems: number; total: number } | null>(null);
  const [pressedVisual, setPressedVisual] = useState({ left: false, right: false, jump: false });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dpadRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<GameState>(createGameState(STAGES[0]));
  const inputRef = useRef({ left: false, right: false });
  const movePointersRef = useRef<Map<number, 'left' | 'right'>>(new Map());
  const themeRef = useRef(THEMES[themeId] ?? THEMES.princess);
  const onStageClearRef = useRef(onStageClear);
  const spritesRef = useRef<Partial<Record<PrincessSpriteKey, HTMLImageElement>>>({});
  const clearModalTimerRef = useRef<number | null>(null);
  const [clearSpriteFailed, setClearSpriteFailed] = useState(false);

  // Preload princess sprites; a slot is only filled once its image has decoded successfully.
  useEffect(() => {
    let cancelled = false;
    const images: HTMLImageElement[] = [];
    (Object.keys(PRINCESS_SPRITE_SRCS) as PrincessSpriteKey[]).forEach((key) => {
      const img = new Image();
      img.decoding = 'async';
      const commit = () => {
        if (!cancelled && img.complete && img.naturalWidth > 0) {
          spritesRef.current[key] = img;
        }
      };
      img.onload = commit;
      img.onerror = () => {
        // Leave the slot empty so the geometric fallback keeps drawing.
      };
      img.src = PRINCESS_SPRITE_SRCS[key];
      images.push(img);
      if (img.complete) commit();
    });
    return () => {
      cancelled = true;
      for (const img of images) {
        img.onload = null;
        img.onerror = null;
      }
      spritesRef.current = {};
    };
  }, []);

  useEffect(() => {
    themeRef.current = THEMES[themeId] ?? THEMES.princess;
  }, [themeId]);

  useEffect(() => {
    onStageClearRef.current = onStageClear;
  }, [onStageClear]);

  const clearInputs = useCallback(() => {
    inputRef.current = { left: false, right: false };
    movePointersRef.current.clear();
    setPressedVisual({ left: false, right: false, jump: false });
  }, []);

  const clearModalTimer = useCallback(() => {
    if (clearModalTimerRef.current !== null) {
      window.clearTimeout(clearModalTimerRef.current);
      clearModalTimerRef.current = null;
    }
  }, []);

  // Cancel any pending stage-clear modal timer on unmount.
  useEffect(() => clearModalTimer, [clearModalTimer]);

  const startStage = useCallback(
    (idx: number) => {
      const stage = STAGES[idx] ?? STAGES[0];
      clearModalTimer();
      setStageIndex(idx);
      stateRef.current = createGameState(stage);
      setGemCount(0);
      setClearInfo(null);
      setShowStageModal(false);
      clearInputs();
    },
    [clearInputs, clearModalTimer]
  );

  // Release any held movement whenever a modal opens so input can never get stuck.
  const modalOpen = showStageModal || clearInfo !== null;
  useEffect(() => {
    if (modalOpen) clearInputs();
  }, [modalOpen, clearInputs]);

  const triggerJump = useCallback(() => {
    soundEngine.unlock();
    stateRef.current.jumpBufferTimer = 0.14;
  }, []);

  const syncMovePointers = useCallback(() => {
    let left = false;
    let right = false;
    for (const dir of movePointersRef.current.values()) {
      if (dir === 'left') left = true;
      if (dir === 'right') right = true;
    }
    inputRef.current.left = left;
    inputRef.current.right = right;
    setPressedVisual((prev) => ({ ...prev, left, right }));
  }, []);

  const resolveDpadDir = (clientX: number): 'left' | 'right' | null => {
    const el = dpadRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const rel = clientX - rect.left;
    if (rel < -30 || rel > rect.width + 30) return null;
    return rel < rect.width / 2 ? 'left' : 'right';
  };

  // For a pointer already held/captured by the D-pad: never drop it while dragging,
  // just clamp to whichever side of the D-pad's horizontal center it is on.
  const resolveHeldDpadDir = (clientX: number): 'left' | 'right' | null => {
    const el = dpadRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    return clientX - rect.left < rect.width / 2 ? 'left' : 'right';
  };

  // Keyboard support for desktop preview & testing
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.left = true;
        setPressedVisual((p) => ({ ...p, left: true }));
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.right = true;
        setPressedVisual((p) => ({ ...p, right: true }));
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (!e.repeat) triggerJump();
        setPressedVisual((p) => ({ ...p, jump: true }));
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        inputRef.current.left = false;
        setPressedVisual((p) => ({ ...p, left: false }));
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        inputRef.current.right = false;
        setPressedVisual((p) => ({ ...p, right: false }));
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        setPressedVisual((p) => ({ ...p, jump: false }));
      }
    };
    const blur = () => clearInputs();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [triggerJump, clearInputs]);

  // Main requestAnimationFrame loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const spawnBurst = (
      g: GameState,
      x: number,
      y: number,
      count: number,
      colors: string[],
      speed = 180
    ) => {
      const kinds: Array<'star' | 'heart' | 'circle'> = ['star', 'heart', 'circle'];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const spd = speed * (0.45 + Math.random() * 0.75);
        g.particles.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 60,
          life: 0.75,
          maxLife: 0.75,
          color: colors[i % colors.length],
          size: 7 + Math.random() * 6,
          kind: kinds[i % kinds.length],
        });
      }
    };

    const step = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(step);
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      // Hidden / not-yet-laid-out canvas: skip so scale & camera never become 0/Infinity/NaN.
      if (cw <= 0 || ch <= 0) {
        rafId = requestAnimationFrame(step);
        return;
      }
      if (canvas.width !== Math.floor(cw * dpr) || canvas.height !== Math.floor(ch * dpr)) {
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(step);
        return;
      }

      const g = stateRef.current;
      const gc = themeRef.current.gameColors;
      g.time += dt;

      // Update moving platforms
      for (const p of g.platforms) {
        p.prevX = p.curX;
        p.prevY = p.curY;
        if (p.kind === 'moving' && p.moveRange && p.moveSpeed) {
          const offset = Math.sin(g.time * p.moveSpeed) * p.moveRange;
          if (p.moveAxis === 'x') p.curX = p.x + offset;
          if (p.moveAxis === 'y') p.curY = p.y + offset;
        }
      }

      // Trampoline squash decay
      for (let i = 0; i < g.trampolineSquash.length; i++) {
        g.trampolineSquash[i] = Math.max(0, g.trampolineSquash[i] - dt * 3.5);
      }

      if (g.gemComboTimer > 0) {
        g.gemComboTimer -= dt;
        if (g.gemComboTimer <= 0) g.gemCombo = 0;
      }

      // Physics update
      if (!g.cleared) {
        if (g.bubbleTimer > 0) {
          // Gentle bubble rescue back to safe platform
          g.bubbleTimer -= dt;
          const t = 1 - Math.max(0, g.bubbleTimer) / 0.72;
          const ease = 1 - Math.pow(1 - t, 3);
          g.px = g.bubbleStartX + (g.safeX - g.bubbleStartX) * ease;
          g.py = g.bubbleStartY + (g.safeY - 40 - g.bubbleStartY) * ease - Math.sin(t * Math.PI) * 55;
          g.vx = 0;
          g.vy = 0;
          if (g.bubbleTimer <= 0) {
            g.jumpsLeft = 2;
          }
        } else {
          // Horizontal movement
          let moveDir = 0;
          if (inputRef.current.left) moveDir -= 1;
          if (inputRef.current.right) moveDir += 1;

          const targetVx = moveDir * MOVE_SPEED;
          g.vx += (targetVx - g.vx) * Math.min(1, dt * 16);
          if (Math.abs(g.vx) < 4 && moveDir === 0) g.vx = 0;
          if (moveDir !== 0) {
            g.facing = moveDir > 0 ? 1 : -1;
            if (g.onGround) g.walkPhase += dt * 11;
          }

          // Timers
          if (g.onGround) {
            g.coyoteTimer = 0.14;
            g.jumpsLeft = 2;
          } else {
            g.coyoteTimer = Math.max(0, g.coyoteTimer - dt);
          }

          if (g.jumpBufferTimer > 0) {
            g.jumpBufferTimer -= dt;
            if (g.coyoteTimer > 0) {
              g.vy = JUMP_VELOCITY;
              g.onGround = false;
              g.coyoteTimer = 0;
              g.jumpsLeft = 1;
              g.jumpBufferTimer = 0;
              soundEngine.playJump(false);
              spawnBurst(g, g.px + PLAYER_W / 2, g.py + PLAYER_H, 6, ['#ffe66d', '#ffffff', '#ff9ad5'], 120);
            } else if (g.jumpsLeft > 0) {
              g.vy = DOUBLE_JUMP_VELOCITY;
              g.jumpsLeft -= 1;
              g.jumpBufferTimer = 0;
              soundEngine.playJump(true);
              spawnBurst(g, g.px + PLAYER_W / 2, g.py + PLAYER_H, 10, ['#ffe66d', '#ff85c0', '#c4b5fd'], 165);
            }
          }

          // Gravity
          g.vy = Math.min(760, g.vy + GRAVITY * dt);

          const prevBottom = g.py + PLAYER_H;
          g.px += g.vx * dt;
          g.py += g.vy * dt;

          // World horizontal bounds
          if (g.px < 12) g.px = 12;
          if (g.px > g.stage.width - PLAYER_W - 12) g.px = g.stage.width - PLAYER_W - 12;

          // Platform collisions (one-way friendly for clouds & solid ground top)
          const wasOnGround = g.onGround;
          g.onGround = false;
          for (const plat of g.platforms) {
            const withinX = g.px + PLAYER_W - 8 > plat.curX && g.px + 8 < plat.curX + plat.w;
            // Never snap while jumping upward.
            if (!withinX || g.vy < 0) continue;
            const normalLanding =
              prevBottom <= plat.prevY + 14 && g.py + PLAYER_H >= plat.curY;
            // Keep riding a descending platform even if it drops slightly faster than gravity.
            const ridingDown =
              wasOnGround &&
              plat.curY > plat.prevY &&
              prevBottom >= plat.prevY - 4 &&
              prevBottom <= plat.prevY + 14 &&
              g.py + PLAYER_H <= plat.curY + 16;
            if (normalLanding || ridingDown) {
              g.py = plat.curY - PLAYER_H;
              g.vy = 0;
              g.onGround = true;
              // Carry player with moving platform
              g.px += plat.curX - plat.prevX;
              if (plat.kind === 'ground' || plat.kind === 'cloud') {
                g.safeX = Math.max(plat.curX + 16, Math.min(plat.curX + plat.w - PLAYER_W - 16, g.px));
                g.safeY = plat.curY - PLAYER_H;
              }
            }
          }

          // Trampolines
          g.stage.trampolines.forEach((tramp, idx) => {
            const withinX = g.px + PLAYER_W - 6 > tramp.x && g.px + 6 < tramp.x + tramp.w;
            if (
              withinX &&
              g.vy >= 0 &&
              // Generous so walking straight into a trampoline still bounces.
              prevBottom <= tramp.y + 26 &&
              g.py + PLAYER_H >= tramp.y
            ) {
              g.py = tramp.y - PLAYER_H;
              g.vy = TRAMPOLINE_VELOCITY;
              g.onGround = false;
              g.jumpsLeft = 1;
              g.trampolineSquash[idx] = 1;
              soundEngine.playBounce();
              spawnBurst(g, tramp.x + tramp.w / 2, tramp.y, 12, ['#ff9ad5', '#ffe66d', '#ffffff'], 200);
            }
          });

          // Fall rescue into magical bubble (never game over!)
          if (g.py > WORLD_HEIGHT + 45) {
            g.bubbleTimer = 0.72;
            g.bubbleStartX = g.px;
            g.bubbleStartY = WORLD_HEIGHT - 20;
            soundEngine.playBubble();
            spawnBurst(g, g.px + PLAYER_W / 2, WORLD_HEIGHT - 30, 10, ['#bae6fd', '#fbcfe8', '#ffffff'], 150);
          }

          // Collect gems
          const pcx = g.px + PLAYER_W / 2;
          const pcy = g.py + PLAYER_H / 2;
          for (const gem of g.stage.gems) {
            if (g.collectedGems.has(gem.id)) continue;
            const dx = pcx - gem.x;
            const dy = pcy - gem.y;
            if (dx * dx + dy * dy < 38 * 38) {
              g.collectedGems.add(gem.id);
              soundEngine.playGem(g.gemCombo);
              g.gemCombo += 1;
              g.gemComboTimer = 1.6;
              setGemCount(g.collectedGems.size);
              spawnBurst(g, gem.x, gem.y, 10, ['#ffe66d', '#ff77be', '#93c5fd', '#ffffff'], 170);
            }
          }

          // Goal castle reached!
          if (g.px + PLAYER_W >= g.stage.goalX + 20) {
            g.cleared = true;
            soundEngine.playFanfare();
            spawnBurst(g, g.stage.goalX + 75, g.stage.goalY - 120, 26, ['#ffe66d', '#ff77be', '#c4b5fd', '#7dd3fc'], 280);
            spawnBurst(g, g.stage.goalX + 30, g.stage.goalY - 170, 22, ['#ff9ad5', '#fff280', '#ffffff'], 250);
            onStageClearRef.current(g.stage.id, g.collectedGems.size, g.stage.gems.length);
            if (clearModalTimerRef.current !== null) {
              window.clearTimeout(clearModalTimerRef.current);
            }
            clearModalTimerRef.current = window.setTimeout(() => {
              clearModalTimerRef.current = null;
              setClearInfo({
                gems: g.collectedGems.size,
                total: g.stage.gems.length,
              });
            }, 650);
          }
        }
      } else if (Math.random() < 0.08) {
        // Ongoing celebration fireworks
        spawnBurst(
          g,
          g.stage.goalX + (Math.random() - 0.3) * 180,
          g.stage.goalY - 90 - Math.random() * 140,
          12,
          ['#ffe66d', '#ff85c0', '#c4b5fd', '#7dd3fc'],
          210
        );
      }

      // Update particles
      for (let i = g.particles.length - 1; i >= 0; i--) {
        const pt = g.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 260 * dt;
        pt.life -= dt;
        if (pt.life <= 0) g.particles.splice(i, 1);
      }

      // Compute camera
      const scale = ch / WORLD_HEIGHT;
      const viewWorldW = cw / scale;
      const targetCam = Math.max(0, Math.min(g.stage.width - viewWorldW, g.px - viewWorldW * 0.35));
      g.cameraX += (targetCam - g.cameraX) * Math.min(1, dt * 7);

      // ============== RENDER ==============
      ctx.save();
      ctx.scale(dpr, dpr);

      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, ch);
      skyGrad.addColorStop(0, gc.skyTop);
      skyGrad.addColorStop(1, gc.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, cw, ch);

      ctx.scale(scale, scale);

      // Rainbow arc (parallax 0.15)
      const rbX = 420 - g.cameraX * 0.15;
      const rainbowColors = ['#ffb3d9', '#ffd1a9', '#fff3a8', '#b8f2c9', '#b5e2ff', '#d5c2ff'];
      rainbowColors.forEach((col, i) => {
        ctx.beginPath();
        ctx.arc(rbX, 460, 310 - i * 13, Math.PI, 0);
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 14;
        ctx.stroke();
      });
      ctx.globalAlpha = 1;

      // Decorative smiling background clouds (parallax 0.25)
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 390 - g.cameraX * 0.25) % (viewWorldW + 460) + (viewWorldW + 460)) % (viewWorldW + 460) - 180;
        const cy = 92 + (i % 3) * 46;
        ctx.fillStyle = 'rgba(255,255,255,0.82)';
        ctx.beginPath();
        ctx.arc(cx, cy, 34, 0, Math.PI * 2);
        ctx.arc(cx + 30, cy - 10, 40, 0, Math.PI * 2);
        ctx.arc(cx + 62, cy, 32, 0, Math.PI * 2);
        ctx.fill();
        // Cute face on every other cloud
        if (i % 2 === 0) {
          ctx.fillStyle = '#8b5e83';
          ctx.beginPath();
          ctx.arc(cx + 22, cy - 4, 3.2, 0, Math.PI * 2);
          ctx.arc(cx + 42, cy - 4, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#8b5e83';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(cx + 32, cy - 1, 6, 0.2, Math.PI - 0.2);
          ctx.stroke();
        }
      }

      // Far hills (parallax 0.35)
      ctx.fillStyle = gc.hillFar;
      ctx.beginPath();
      ctx.moveTo(0, WORLD_HEIGHT);
      for (let x = -100; x <= viewWorldW + 200; x += 260) {
        const hx = x - ((g.cameraX * 0.35) % 260);
        ctx.quadraticCurveTo(hx + 130, 340, hx + 260, 455);
      }
      ctx.lineTo(viewWorldW + 200, WORLD_HEIGHT);
      ctx.closePath();
      ctx.fill();

      // Near hills (parallax 0.55)
      ctx.fillStyle = gc.hillNear;
      ctx.beginPath();
      ctx.moveTo(0, WORLD_HEIGHT);
      for (let x = -120; x <= viewWorldW + 240; x += 280) {
        const hx = x - ((g.cameraX * 0.55) % 280);
        ctx.quadraticCurveTo(hx + 140, 405, hx + 280, 500);
      }
      ctx.lineTo(viewWorldW + 240, WORLD_HEIGHT);
      ctx.closePath();
      ctx.fill();

      // World space camera transform
      ctx.save();
      ctx.translate(-g.cameraX, 0);

      // Draw platforms
      for (const p of g.platforms) {
        if (p.kind === 'ground') {
          ctx.fillStyle = gc.dirt;
          ctx.beginPath();
          ctx.roundRect(p.curX, p.curY, p.w, p.h + 40, [24, 24, 0, 0]);
          ctx.fill();

          ctx.fillStyle = gc.grassTop;
          ctx.beginPath();
          ctx.roundRect(p.curX, p.curY, p.w, 30, [24, 24, 14, 14]);
          ctx.fill();

          // Cute little flowers on grass
          for (let fx = p.curX + 36; fx < p.curX + p.w - 30; fx += 92) {
            ctx.fillStyle = fx % 184 === 36 ? '#ff99cc' : '#ffe066';
            ctx.beginPath();
            ctx.arc(fx, p.curY + 12, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(fx, p.curY + 12, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Fluffy cloud platform
          ctx.save();
          ctx.fillStyle = p.kind === 'moving' ? '#fff4fd' : '#ffffff';
          ctx.strokeStyle = p.kind === 'moving' ? '#f472b6' : '#e2c9f7';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(p.curX, p.curY, p.w, p.h, 18);
          ctx.fill();
          ctx.stroke();

          // Cloud puffs along top
          ctx.fillStyle = p.kind === 'moving' ? '#fff4fd' : '#ffffff';
          for (let cx = p.curX + 22; cx <= p.curX + p.w - 22; cx += 34) {
            ctx.beginPath();
            ctx.arc(cx, p.curY + 4, 18, Math.PI, 0);
            ctx.fill();
          }
          // Cute closed-eye smile in center of cloud
          const midX = p.curX + p.w / 2;
          const midY = p.curY + p.h / 2 + 2;
          ctx.strokeStyle = '#c490d1';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(midX - 16, midY, 5, Math.PI, 0);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(midX + 16, midY, 5, Math.PI, 0);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Draw flower trampolines
      g.stage.trampolines.forEach((tramp, idx) => {
        const squash = g.trampolineSquash[idx];
        const yOff = squash * 8;
        ctx.save();
        // Legs
        ctx.strokeStyle = '#a78bfa';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(tramp.x + 18, tramp.y + 12 + yOff);
        ctx.lineTo(tramp.x + 14, tramp.y + 24);
        ctx.moveTo(tramp.x + tramp.w - 18, tramp.y + 12 + yOff);
        ctx.lineTo(tramp.x + tramp.w - 14, tramp.y + 24);
        ctx.stroke();

        // Pink flower cushion
        ctx.fillStyle = '#ff8cc8';
        ctx.strokeStyle = '#d9468f';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(tramp.x, tramp.y + yOff, tramp.w, 20 - squash * 5, 12);
        ctx.fill();
        ctx.stroke();
        // Yellow center
        ctx.fillStyle = '#ffe66d';
        ctx.beginPath();
        ctx.ellipse(tramp.x + tramp.w / 2, tramp.y + 8 + yOff, 14, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Draw Goal Fairytale Castle
      {
        const gx = g.stage.goalX;
        const gy = g.stage.goalY;
        ctx.save();
        // Main body
        ctx.fillStyle = gc.castleWall;
        ctx.strokeStyle = '#d896c8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(gx + 18, gy - 110, 114, 110, 10);
        ctx.fill();
        ctx.stroke();
        // Side towers
        ctx.fillRect(gx + 6, gy - 135, 32, 135);
        ctx.strokeRect(gx + 6, gy - 135, 32, 135);
        ctx.fillRect(gx + 112, gy - 135, 32, 135);
        ctx.strokeRect(gx + 112, gy - 135, 32, 135);
        // Center tall tower
        ctx.fillRect(gx + 52, gy - 165, 46, 65);
        ctx.strokeRect(gx + 52, gy - 165, 46, 65);
        // Roofs
        const drawRoof = (rx: number, ry: number, rw: number, rh: number) => {
          ctx.fillStyle = gc.castleRoof;
          ctx.beginPath();
          ctx.moveTo(rx + rw / 2, ry - rh);
          ctx.lineTo(rx - 4, ry);
          ctx.lineTo(rx + rw + 4, ry);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        };
        drawRoof(gx + 6, gy - 135, 32, 42);
        drawRoof(gx + 112, gy - 135, 32, 42);
        drawRoof(gx + 52, gy - 165, 46, 56);
        // Flag
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(gx + 75, gy - 221);
        ctx.lineTo(gx + 75, gy - 248);
        ctx.stroke();
        ctx.fillStyle = '#ff6fb7';
        ctx.beginPath();
        ctx.moveTo(gx + 75, gy - 248);
        ctx.lineTo(gx + 104, gy - 238);
        ctx.lineTo(gx + 75, gy - 228);
        ctx.closePath();
        ctx.fill();
        // Door
        ctx.fillStyle = '#f48fb1';
        ctx.beginPath();
        ctx.roundRect(gx + 57, gy - 54, 36, 54, [18, 18, 0, 0]);
        ctx.fill();
        ctx.stroke();
        // Twinkling star over castle
        drawStarShape(ctx, gx + 75, gy - 262 + Math.sin(g.time * 4) * 5, 13, gc.accentSparkle);
        ctx.restore();
      }

      // Draw Gems
      for (const gem of g.stage.gems) {
        if (g.collectedGems.has(gem.id)) continue;
        const bob = Math.sin(g.time * 3.6 + gem.id) * 6;
        const gy = gem.y + bob;
        if (gem.kind === 'diamond') {
          drawDiamondShape(ctx, gem.x, gy, 17);
        } else if (gem.kind === 'star') {
          drawStarShape(ctx, gem.x, gy, 18, '#ffe066');
          drawStarShape(ctx, gem.x, gy, 11, '#fff9c4');
        } else {
          drawHeartShape(ctx, gem.x, gy, 16, '#ff77b7');
          drawHeartShape(ctx, gem.x - 2, gy - 2, 7, '#ffd1e8');
        }
      }

      // Draw Chibi Princess
      {
        const cx = g.px + PLAYER_W / 2;
        const bottomY = g.py + PLAYER_H;
        const moving = g.onGround && Math.abs(g.vx) > 20;
        const sprites = spritesRef.current;
        const sprite = g.cleared ? sprites.happy : !g.onGround ? sprites.jump : sprites.idle;

        if (sprite) {
          let lift = 0;
          let sx = 1;
          let sy = 1;
          let rot = 0;
          let flip: 1 | -1 = g.facing;

          if (g.cleared) {
            // Cheerful celebratory bounce with festive squash on landing & stretch at the top
            const bounce = Math.abs(Math.sin(g.time * 7.5));
            lift = bounce * 14;
            const contact = Math.pow(1 - bounce, 3);
            sx = 1 + contact * 0.1 - bounce * 0.03;
            sy = 1 - contact * 0.09 + bounce * 0.05;
            rot = Math.sin(g.time * 3.75) * 0.05;
            flip = 1;
          } else if (!g.onGround) {
            // Dynamic tilt: lean back while rising, forward while falling
            const v = Math.max(-1, Math.min(1, g.vy / -JUMP_VELOCITY));
            rot = v * 0.16;
            const stretch = Math.min(1, Math.abs(g.vy) / -JUMP_VELOCITY);
            sy = 1 + stretch * 0.06;
            sx = 1 - stretch * 0.04;
          } else if (moving) {
            // Walking bob with squash on each footfall
            const step = Math.abs(Math.sin(g.walkPhase));
            lift = step * 5;
            sx = 1 + (1 - step) * 0.05 - step * 0.02;
            sy = 1 - (1 - step) * 0.06 + step * 0.03;
            rot = Math.sin(g.walkPhase) * 0.035;
          } else {
            // Gentle idle breathing
            const breath = Math.sin(g.time * 2.4);
            sy = 1 + breath * 0.018;
            sx = 1 - breath * 0.012;
          }

          ctx.save();
          ctx.translate(cx, bottomY);

          // Soft shadow on ground (stays on the floor, shrinks as she lifts)
          if (g.onGround) {
            const shrink = 1 - Math.min(lift, 14) / 40;
            ctx.fillStyle = 'rgba(130, 55, 110, 0.2)';
            ctx.beginPath();
            ctx.ellipse(0, 0, 24 * shrink, 6 * shrink, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.translate(0, -lift);
          ctx.scale(flip, 1);
          // Rotate around her middle, squash/stretch anchored at her feet
          ctx.translate(0, -SPRITE_SIZE / 2);
          ctx.rotate(rot);
          ctx.translate(0, SPRITE_SIZE / 2);
          ctx.scale(sx, sy);

          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.shadowColor = 'rgba(120, 40, 100, 0.22)';
          ctx.shadowBlur = 6;
          ctx.shadowOffsetY = 2;
          ctx.drawImage(
            sprite,
            -SPRITE_SIZE / 2,
            -SPRITE_SIZE + SPRITE_FOOT_OFFSET,
            SPRITE_SIZE,
            SPRITE_SIZE
          );
          ctx.shadowColor = 'transparent';
          ctx.shadowBlur = 0;
          ctx.shadowOffsetY = 0;

          // Rescue magic bubble overlay
          if (g.bubbleTimer > 0) {
            ctx.fillStyle = 'rgba(186, 230, 253, 0.38)';
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(0, -44, 52, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.beginPath();
            ctx.ellipse(-20, -72, 9, 5, -0.6, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        } else {
          // Fallback: original geometric princess (sprite not loaded yet / failed)
          const hop = moving ? Math.abs(Math.sin(g.walkPhase)) * 5 : 0;

          ctx.save();
          ctx.translate(cx, bottomY - hop);
          ctx.scale(g.facing, 1);

          // Soft shadow on ground
          if (g.onGround) {
            ctx.fillStyle = 'rgba(130, 55, 110, 0.18)';
            ctx.beginPath();
            ctx.ellipse(0, hop, 20, 5, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          // Hair back
          ctx.fillStyle = '#f6c453';
          ctx.strokeStyle = '#a86018';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(-2, -40, 21, 19, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Shoes
          const legSwing = g.onGround ? Math.sin(g.walkPhase) * 6 : 5;
          ctx.fillStyle = gc.dressMain;
          ctx.beginPath();
          ctx.ellipse(-7 + legSwing, -3, 6.5, 4, 0, 0, Math.PI * 2);
          ctx.ellipse(7 - legSwing, -3, 6.5, 4, 0, 0, Math.PI * 2);
          ctx.fill();

          // Dress
          const dressFlare = g.onGround ? 0 : 5;
          ctx.fillStyle = gc.dressMain;
          ctx.strokeStyle = '#a82c6e';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-10, -28);
          ctx.lineTo(10, -28);
          ctx.lineTo(22 + dressFlare, -5);
          ctx.quadraticCurveTo(0, 1, -22 - dressFlare, -5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Dress frill highlight
          ctx.fillStyle = gc.dressLight;
          ctx.beginPath();
          ctx.moveTo(-13, -16);
          ctx.quadraticCurveTo(0, -11, 13, -16);
          ctx.lineTo(19 + dressFlare * 0.7, -6);
          ctx.quadraticCurveTo(0, -1, -19 - dressFlare * 0.7, -6);
          ctx.closePath();
          ctx.fill();

          // Arms
          ctx.strokeStyle = '#ffe2c9';
          ctx.lineWidth = 6.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-10, -24);
          ctx.lineTo(-20, g.onGround ? -17 : -32);
          ctx.moveTo(10, -24);
          ctx.lineTo(21, g.onGround ? -20 : -35);
          ctx.stroke();

          // Head
          ctx.fillStyle = '#ffe6d2';
          ctx.strokeStyle = '#a86018';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(0, -42, 16.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Bangs
          ctx.fillStyle = '#ffd166';
          ctx.beginPath();
          ctx.arc(0, -44, 16.5, Math.PI * 1.05, Math.PI * 1.95);
          ctx.quadraticCurveTo(8, -46, 0, -43);
          ctx.quadraticCurveTo(-8, -46, -16, -44);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Eyes & smile
          ctx.fillStyle = '#5c2d4a';
          ctx.beginPath();
          ctx.arc(-4.5, -39, 2.7, 0, Math.PI * 2);
          ctx.arc(6.5, -39, 2.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(-5.3, -40, 1.1, 0, Math.PI * 2);
          ctx.arc(5.7, -40, 1.1, 0, Math.PI * 2);
          ctx.fill();
          // Cheeks
          ctx.fillStyle = 'rgba(255, 130, 175, 0.65)';
          ctx.beginPath();
          ctx.ellipse(-9, -35, 3, 1.8, 0, 0, Math.PI * 2);
          ctx.ellipse(10, -35, 3, 1.8, 0, 0, Math.PI * 2);
          ctx.fill();
          // Smile
          ctx.strokeStyle = '#c23b68';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(1.5, -35.5, 3.8, 0.15, Math.PI - 0.15);
          ctx.stroke();

          // Tiara
          ctx.fillStyle = '#ffe066';
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-10, -56);
          ctx.lineTo(-7, -65);
          ctx.lineTo(-2, -60);
          ctx.lineTo(0, -68);
          ctx.lineTo(2, -60);
          ctx.lineTo(7, -65);
          ctx.lineTo(10, -56);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Rescue magic bubble overlay
          if (g.bubbleTimer > 0) {
            ctx.fillStyle = 'rgba(186, 230, 253, 0.38)';
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(0, -30, 42, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }

          ctx.restore();
        }
      }

      // Draw Particles
      for (const pt of g.particles) {
        const alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (pt.kind === 'star') {
          drawStarShape(ctx, pt.x, pt.y, pt.size, pt.color);
        } else if (pt.kind === 'heart') {
          drawHeartShape(ctx, pt.x, pt.y, pt.size, pt.color);
        } else {
          ctx.fillStyle = pt.color;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.restore(); // camera
      ctx.restore(); // scale & dpr

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const currentStage = STAGES[stageIndex] ?? STAGES[0];
  const hasNextStage = stageIndex < STAGES.length - 1;

  return (
    <div className="platformer-root">
      <canvas ref={canvasRef} className="platformer-canvas" />

      {/* Top HUD */}
      <div className="platformer-hud">
        <HomeButton onClick={onRequestExit} />

        <div className="hud-right-pill">
          <span className="hud-gem-count">
            <span aria-hidden="true">💎</span>
            <span>× {gemCount}</span>
          </span>
          <button
            type="button"
            className="hud-stage-btn"
            onClick={() => {
              soundEngine.playPop(700);
              setShowStageModal(true);
            }}
          >
            ステージ {currentStage.id} ▾
          </button>
        </div>
      </div>

      {/* Bottom Touch Controls */}
      <div className="platformer-controls">
        <div
          ref={dpadRef}
          className="dpad-group"
          onPointerDown={(e) => {
            e.preventDefault();
            soundEngine.unlock();
            e.currentTarget.setPointerCapture(e.pointerId);
            const dir = resolveDpadDir(e.clientX);
            if (dir) {
              movePointersRef.current.set(e.pointerId, dir);
              syncMovePointers();
            }
          }}
          onPointerMove={(e) => {
            const prevDir = movePointersRef.current.get(e.pointerId);
            if (!prevDir) return;
            const dir = resolveHeldDpadDir(e.clientX);
            if (dir && dir !== prevDir) {
              movePointersRef.current.set(e.pointerId, dir);
              syncMovePointers();
            }
          }}
          onPointerUp={(e) => {
            movePointersRef.current.delete(e.pointerId);
            syncMovePointers();
          }}
          onPointerCancel={(e) => {
            movePointersRef.current.delete(e.pointerId);
            syncMovePointers();
          }}
          onLostPointerCapture={(e) => {
            movePointersRef.current.delete(e.pointerId);
            syncMovePointers();
          }}
        >
          <div
            className={`touch-btn touch-btn-move ${pressedVisual.left ? 'pressed' : ''}`}
            role="button"
            aria-label="ひだり"
          >
            ◀
          </div>
          <div
            className={`touch-btn touch-btn-move ${pressedVisual.right ? 'pressed' : ''}`}
            role="button"
            aria-label="みぎ"
          >
            ▶
          </div>
        </div>

        <button
          type="button"
          className={`touch-btn touch-btn-jump ${pressedVisual.jump ? 'pressed' : ''}`}
          aria-label="ジャンプ"
          onPointerDown={(e) => {
            e.preventDefault();
            triggerJump();
            setPressedVisual((p) => ({ ...p, jump: true }));
          }}
          onPointerUp={() => setPressedVisual((p) => ({ ...p, jump: false }))}
          onPointerLeave={() => setPressedVisual((p) => ({ ...p, jump: false }))}
          onPointerCancel={() => setPressedVisual((p) => ({ ...p, jump: false }))}
        >
          ⬆
        </button>
      </div>

      {/* Stage Selector Modal */}
      {showStageModal && (
        <div className="modal-backdrop" onClick={() => setShowStageModal(false)}>
          <div className="modal-card modal-card-wide" onClick={(e) => e.stopPropagation()}>
            <div className="parent-header">
              <h2>🏰 ステージを えらんでね</h2>
              <button
                type="button"
                className="parent-close-btn"
                onClick={() => setShowStageModal(false)}
              >
                とじる
              </button>
            </div>
            <div className="stage-grid">
              {STAGES.map((st, idx) => {
                const stProg = progress[st.id];
                return (
                  <button
                    key={st.id}
                    type="button"
                    className={`stage-tile ${idx === stageIndex ? 'active' : ''}`}
                    onClick={() => {
                      soundEngine.playSparkle();
                      startStage(idx);
                    }}
                  >
                    <div className="stage-tile-top">
                      <span>
                        {st.emoji} ステージ {st.id}：{st.name}
                      </span>
                      <span>{stProg?.cleared ? '👑' : ''}</span>
                    </div>
                    <div className="stage-tile-sub">
                      💎 ベスト：{stProg ? stProg.bestGems : 0} / {st.gems.length} こ
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Stage Clear Celebration Modal */}
      {clearInfo && (
        <div className="modal-backdrop">
          <div className="modal-card">
            {clearSpriteFailed ? (
              <div className="exit-modal-emoji" aria-hidden="true">
                👑🎉✨
              </div>
            ) : (
              <div className="clear-princess-wrap" aria-hidden="true">
                <span className="clear-sparkle clear-sparkle-left">✨</span>
                <span className="clear-sparkle clear-sparkle-crown">👑</span>
                <span className="clear-sparkle clear-sparkle-right">🎉</span>
                <img
                  className="clear-princess-sprite"
                  src="./sprites/princess-happy.png"
                  alt=""
                  draggable={false}
                  onError={() => setClearSpriteFailed(true)}
                />
              </div>
            )}
            <h2 className="exit-modal-title">ステージ {currentStage.id} クリア！</h2>
            <p className="exit-modal-sub">おしろに ついたよ！すごいね！</p>
            <div className="clear-gem-summary">
              <span>💎</span>
              <span>
                {clearInfo.gems} / {clearInfo.total} こ
              </span>
            </div>
            <div className="exit-modal-actions">
              <button
                type="button"
                className="glossy-btn btn-stay"
                onClick={() => {
                  soundEngine.playPop(700);
                  startStage(stageIndex);
                }}
              >
                🔁 もういっかい
              </button>
              <button
                type="button"
                className="glossy-btn btn-confirm-exit"
                onClick={() => {
                  soundEngine.playSparkle();
                  startStage(hasNextStage ? stageIndex + 1 : 0);
                }}
              >
                {hasNextStage ? '✨ つぎのステージへ' : '🏰 ステージ1へ'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
