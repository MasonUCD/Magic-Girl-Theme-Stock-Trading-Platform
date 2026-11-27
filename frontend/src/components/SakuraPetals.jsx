import { useEffect, useRef } from "react";

const COLORS = [
  "255,183,213",
  "255,143,191",
  "255,209,230",
  "255,194,224",
  "255,226,196",
];

function createPetal(width, height) {
  return {
    x: Math.random() * width,
    y: Math.random() * height - height,
    size: 5 + Math.random() * 9,
    speed: 0.35 + Math.random() * 0.85,
    sway: 0.6 + Math.random() * 1.6,
    phase: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.018,
    angle: Math.random() * Math.PI * 2,
    opacity: 0.22 + Math.random() * 0.42,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
  };
}

export default function SakuraPetals() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let petals = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = reduced ? 10 : Math.min(44, Math.max(18, Math.floor(width / 42)));
      petals = Array.from({ length: count }, () => createPetal(width, height));
    };

    const drawPetal = (petal) => {
      const { size } = petal;
      ctx.save();
      ctx.translate(petal.x, petal.y);
      ctx.rotate(petal.angle);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(size * 0.55, -size * 0.55, size * 1.15, -size * 0.15, size * 1.1, size * 0.35);
      ctx.bezierCurveTo(size * 0.9, size * 0.78, size * 0.25, size * 0.65, 0, 0);
      const gradient = ctx.createLinearGradient(0, 0, size, size * 0.5);
      gradient.addColorStop(0, `rgba(${petal.color},${petal.opacity})`);
      gradient.addColorStop(1, `rgba(${petal.color},${petal.opacity * 0.08})`);
      ctx.fillStyle = gradient;
      ctx.shadowBlur = 10;
      ctx.shadowColor = `rgba(${petal.color},0.45)`;
      ctx.fill();
      ctx.restore();
    };

    let raf = 0;
    let last = performance.now();

    const loop = (now) => {
      const delta = Math.min(40, now - last) / 16.67;
      last = now;
      ctx.clearRect(0, 0, width, height);

      for (const petal of petals) {
        if (!reduced) {
          petal.phase += 0.012 * delta;
          petal.y += petal.speed * delta;
          petal.x += Math.sin(petal.phase) * petal.sway * 0.35 * delta;
          petal.angle += petal.spin * delta;
          if (petal.y > height + 40) {
            Object.assign(petal, createPetal(width, height));
            petal.y = -40;
          }
          if (petal.x < -40) petal.x = width + 20;
          if (petal.x > width + 40) petal.x = -20;
        }
        drawPetal(petal);
      }

      raf = requestAnimationFrame(loop);
    };

    resize();
    raf = requestAnimationFrame(loop);
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="sakura-canvas" aria-hidden="true" />;
}
