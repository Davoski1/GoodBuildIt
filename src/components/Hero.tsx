import React, { useEffect, useRef } from 'react';

interface HeroProps {
  registrationUrl: string;
  communityUrl: string;
}

interface TilePulse {
  col: number;
  row: number;
  startTime: number;
  duration: number;
  peakAlpha: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  radius: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, radius);
}

const ArrowDisc: React.FC = () => (
  <span className="hk-disc" aria-hidden="true">
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  </span>
);

/**
 * Hero section matching the GoodBuild Hackathon poster:
 * - Animated 2D canvas rounded-square grid with subtle shimmer and timed pink highlights
 * - Card entrance animation (hk-heroIn)
 * - Staggered masked 3-line display reveal (hk-rise)
 * - Rotating arrow-badge CTAs for community & pre-registration
 */
export const Hero: React.FC<HeroProps> = ({ registrationUrl, communityUrl }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReduced = motionQuery.matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;

    // Grid geometry tuned to ~21 columns on desktop (~1296px wide)
    const PITCH = 62;
    const TILE_SIZE = 50;
    const RADIUS = 11;

    let cols = 0;
    let rows = 0;
    let offsetX = 0;
    let offsetY = 0;

    // Active timed pink tile highlights
    let pulses: TilePulse[] = [];
    let nextSpawnTime = 0;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      if (width <= 0 || height <= 0) return;

      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.ceil(width / PITCH) + 1;
      rows = Math.ceil(height / PITCH) + 1;
      offsetX = (width - (cols * PITCH - (PITCH - TILE_SIZE))) / 2;
      offsetY = (height - (rows * PITCH - (PITCH - TILE_SIZE))) / 2;
    };

    const spawnPulse = (now: number) => {
      if (cols <= 0 || rows <= 0) return;

      // Avoid repeating an already active coordinate
      const activeKeys = new Set(pulses.map((p) => `${p.col}:${p.row}`));
      let col = 0;
      let row = 0;
      for (let attempt = 0; attempt < 12; attempt++) {
        col = Math.floor(Math.random() * cols);
        row = Math.floor(Math.random() * rows);
        if (!activeKeys.has(`${col}:${row}`)) break;
      }

      pulses.push({
        col,
        row,
        startTime: now,
        duration: 2800 + Math.random() * 1400,
        peakAlpha: 0.55 + Math.random() * 0.2,
      });
    };

    const renderFrame = (now: number, isStatic: boolean) => {
      if (width <= 0 || height <= 0) return;
      ctx.clearRect(0, 0, width, height);

      if (isStatic) {
        // Static reduced-motion accents
        const staticAccents = new Set([
          `${Math.min(cols - 2, Math.max(1, Math.floor(cols * 0.8)))}:${Math.min(rows - 2, Math.max(1, Math.floor(rows * 0.3)))}`,
          `${Math.min(cols - 2, Math.max(1, Math.floor(cols * 0.25)))}:${Math.min(rows - 2, Math.max(1, Math.floor(rows * 0.65)))}`,
        ]);

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = offsetX + c * PITCH;
            const y = offsetY + r * PITCH;
            drawRoundedRect(ctx, x, y, TILE_SIZE, RADIUS);

            if (staticAccents.has(`${c}:${r}`)) {
              ctx.fillStyle = 'rgba(255, 133, 217, 0.58)';
            } else {
              const checker = ((c * 7 + r * 13) % 5) / 5;
              ctx.fillStyle =
                checker > 0.5
                  ? `rgba(255, 255, 255, ${(0.03 + checker * 0.04).toFixed(3)})`
                  : `rgba(26, 13, 38, ${(0.08 + checker * 0.08).toFixed(3)})`;
            }
            ctx.fill();
          }
        }
        return;
      }

      // Prune finished pulses and periodically spawn up to 2 concurrent pink tiles
      pulses = pulses.filter((p) => now - p.startTime < p.duration);
      if (now >= nextSpawnTime) {
        if (pulses.length < 2) {
          spawnPulse(now);
        }
        nextSpawnTime = now + 1100 + Math.random() * 1600;
      }

      const pulseMap = new Map<string, number>();
      for (const p of pulses) {
        const progress = (now - p.startTime) / p.duration;
        // Smooth bell curve (0 -> 1 -> 0)
        const envelope = Math.sin(progress * Math.PI);
        const alpha = p.peakAlpha * envelope * envelope;
        pulseMap.set(`${p.col}:${p.row}`, alpha);
      }

      const t = now * 0.0008;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = offsetX + c * PITCH;
          const y = offsetY + r * PITCH;
          drawRoundedRect(ctx, x, y, TILE_SIZE, RADIUS);

          const pinkAlpha = pulseMap.get(`${c}:${r}`);
          if (pinkAlpha && pinkAlpha > 0.005) {
            ctx.fillStyle = `rgba(255, 133, 217, ${pinkAlpha.toFixed(3)})`;
          } else {
            // Subtle organic shimmer between deep violet and translucent lavender
            const phase = c * 0.65 + r * 0.9 + ((c * 17 + r * 31) % 7);
            const wave = Math.sin(t + phase);
            if (wave >= 0) {
              ctx.fillStyle = `rgba(255, 255, 255, ${(0.02 + wave * 0.045).toFixed(3)})`;
            } else {
              ctx.fillStyle = `rgba(26, 13, 38, ${(0.04 + Math.abs(wave) * 0.11).toFixed(3)})`;
            }
          }
          ctx.fill();
        }
      }
    };

    const tick = (now: number) => {
      renderFrame(now, false);
      rafId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      window.cancelAnimationFrame(rafId);
      syncSize();

      if (prefersReduced) {
        renderFrame(0, true);
        return;
      }

      const now = performance.now();
      if (pulses.length === 0) {
        spawnPulse(now);
        nextSpawnTime = now + 1200;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const resizeObserver = new ResizeObserver(() => {
      syncSize();
      if (prefersReduced) {
        renderFrame(0, true);
      }
    });
    resizeObserver.observe(canvas);

    const handleMotionChange = (event: MediaQueryListEvent) => {
      prefersReduced = event.matches;
      start();
    };
    motionQuery.addEventListener('change', handleMotionChange);

    start();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, []);

  return (
    <section id="early-access" className="hk-poster-wrap">
      <div className="hk-poster">
        <canvas ref={canvasRef} className="hk-tiles" aria-hidden="true" />

        {/* Top Badges */}
        <div className="hk-posterRow">
          <span className="hk-tag">
            <span className="hk-dot" />
            Scholarship live · FUTMINNA (18+)
          </span>
          <span className="hk-tag">GoodBuild × GoodCash · Celo</span>
        </div>

        {/* Staggered Masked Display Headline */}
        <h1 className="hk-disp hk-posterTitle">
          <span className="hk-line">
            <span>Prompt it.</span>
          </span>
          <span className="hk-line">
            <span>Ship it.</span>
          </span>
          <span className="hk-line">
            <span>
              <span className="hk-big">Win ₦150K.</span>
            </span>
          </span>
        </h1>

        {/* Footer Description + Community & Pre-Registration Buttons */}
        <div className="hk-posterFoot">
          <p>
            Build the best GoodDollar app or game on Celo and win the ₦150,000 GoodBuild × GoodCash
            scholarship. Open to FUTMINNA students (18+) — no coding skills required.
          </p>

          <div className="hk-posterActions">
            <a
              href={communityUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hk-cta hk-cta--secondary"
            >
              Join community
              <ArrowDisc />
            </a>

            <a
              href={registrationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hk-cta"
            >
              Pre-registration form
              <ArrowDisc />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
