import { useEffect, useRef } from 'react';

interface SkyLanternsLayerProps {
  lightsOn: boolean;
  celebrationTrigger: number;
}

interface Firefly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
}

interface SkyLantern {
  x: number;
  y: number;
  vx: number;
  vy: number;
  scale: number;
  tilt: number;
  alpha: number;
  life: number;
  maxLife: number;
  swayPhase: number;
  swaySpeed: number;
}

export function SkyLanternsLayer({ lightsOn, celebrationTrigger }: SkyLanternsLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lightsOnRef = useRef(lightsOn);
  const lanternsRef = useRef<SkyLantern[]>([]);

  useEffect(() => {
    lightsOnRef.current = lightsOn;
  }, [lightsOn]);

  useEffect(() => {
    if (celebrationTrigger <= 0) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const burst: SkyLantern[] = [];

    // Release 28 glowing floating sky lanterns from the lower foreground across the full width
    for (let i = 0; i < 28; i++) {
      const spreadX = (Math.random() - 0.5) * Math.min(width * 0.88, 920);
      burst.push({
        x: width / 2 + spreadX,
        y: height * (0.76 + Math.random() * 0.28),
        vx: (Math.random() - 0.5) * 0.55,
        vy: -(0.95 + Math.random() * 1.45),
        scale: 0.65 + Math.random() * 0.85,
        tilt: (Math.random() - 0.5) * 0.14,
        alpha: 0.88 + Math.random() * 0.12,
        life: 0,
        maxLife: 290 + Math.random() * 190,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.02 + Math.random() * 0.02,
      });
    }

    lanternsRef.current = [...lanternsRef.current, ...burst];
  }, [celebrationTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animationId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const fireflies: Firefly[] = Array.from({ length: 22 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -(0.14 + Math.random() * 0.3),
      radius: 1.4 + Math.random() * 2.1,
      phase: Math.random() * Math.PI * 2,
    }));

    let tick = 0;

    const drawLantern = (l: SkyLantern, currentAlpha: number) => {
      const w = 20 * l.scale;
      const h = 28 * l.scale;
      const swayTilt = l.tilt + Math.sin(tick * l.swaySpeed + l.swayPhase) * 0.07;

      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(swayTilt);

      // Soft warm outer glow halo
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, w * 2.5);
      halo.addColorStop(0, `rgba(254, 243, 199, ${currentAlpha * 0.55})`);
      halo.addColorStop(0.45, `rgba(245, 158, 11, ${currentAlpha * 0.24})`);
      halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.beginPath();
      ctx.arc(0, 0, w * 2.5, 0, Math.PI * 2);
      ctx.fillStyle = halo;
      ctx.fill();

      // Tapered paper sky lantern silhouette
      ctx.beginPath();
      ctx.moveTo(-w * 0.42, -h * 0.5);
      ctx.quadraticCurveTo(0, -h * 0.62, w * 0.42, -h * 0.5);
      ctx.lineTo(w * 0.55, -h * 0.05);
      ctx.lineTo(w * 0.34, h * 0.5);
      ctx.lineTo(-w * 0.34, h * 0.5);
      ctx.lineTo(-w * 0.55, -h * 0.05);
      ctx.closePath();

      const bodyGrad = ctx.createLinearGradient(0, -h * 0.55, 0, h * 0.5);
      bodyGrad.addColorStop(0, `rgba(217, 119, 6, ${currentAlpha * 0.85})`);
      bodyGrad.addColorStop(0.55, `rgba(251, 191, 36, ${currentAlpha * 0.92})`);
      bodyGrad.addColorStop(1, `rgba(255, 251, 235, ${currentAlpha})`);
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      ctx.lineWidth = 0.8;
      ctx.strokeStyle = `rgba(254, 240, 138, ${currentAlpha * 0.6})`;
      ctx.stroke();

      // Bright inner flame ember at bottom opening
      ctx.beginPath();
      ctx.arc(0, h * 0.34, w * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${currentAlpha})`;
      ctx.fill();

      ctx.restore();
    };

    const render = () => {
      tick += 1;
      ctx.clearRect(0, 0, width, height);

      const isLit = lightsOnRef.current;

      // Subtle foreground fireflies when illuminated
      if (isLit) {
        for (const f of fireflies) {
          if (!prefersReducedMotion) {
            f.x += f.vx + Math.sin(tick * 0.015 + f.phase) * 0.18;
            f.y += f.vy;
            if (f.y < -20) {
              f.y = height + 20;
              f.x = Math.random() * width;
            }
            if (f.x < -20) f.x = width + 20;
            if (f.x > width + 20) f.x = -20;
          }

          const pulse = prefersReducedMotion ? 0.65 : 0.4 + 0.6 * Math.sin(tick * 0.035 + f.phase);
          const alpha = 0.5 * pulse;
          const glowRadius = f.radius * 4.8;

          const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, glowRadius);
          grad.addColorStop(0, `rgba(254, 240, 138, ${alpha})`);
          grad.addColorStop(0.5, `rgba(245, 158, 11, ${alpha * 0.4})`);
          grad.addColorStop(1, 'rgba(245, 158, 11, 0)');

          ctx.beginPath();
          ctx.arc(f.x, f.y, glowRadius, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();
        }
      }

      // Celebratory floating sky lanterns rendered IN FRONT of text frame boxes
      if (lanternsRef.current.length > 0) {
        const remaining: SkyLantern[] = [];
        for (const l of lanternsRef.current) {
          l.life += 1;
          if (l.life < l.maxLife && l.y > -60) {
            l.x += l.vx + Math.sin(tick * l.swaySpeed + l.swayPhase) * 0.42;
            l.y += l.vy;
            const progress = l.life / l.maxLife;
            const fadeIn = Math.min(1, progress / 0.12);
            const fadeOut = progress > 0.72 ? 1 - (progress - 0.72) / 0.28 : 1;
            const currentAlpha = Math.max(0, l.alpha * fadeIn * fadeOut);

            drawLantern(l, currentAlpha);
            remaining.push(l);
          }
        }
        lanternsRef.current = remaining;
      }

      animationId = window.requestAnimationFrame(render);
    };

    animationId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40"
    />
  );
}
