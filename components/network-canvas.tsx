"use client";

import { useEffect, useRef } from "react";

type Point = { x: number; y: number; z: number };
type Part = { depth: number; paint: () => void };

// Project two opposing helices, with a single light source above the viewer.
// Draw the far side first so that the two strands pass behind one another.
function drawHelix(ctx: CanvasRenderingContext2D, width: number, height: number, turn: number) {
  const radius = height * 0.31;
  const pitch = radius * 4.2;
  const step = pitch / 16;
  const count = Math.ceil((width / 2 + radius) / step);
  const parts: Part[] = [];
  ctx.clearRect(0, 0, width, height);

  function point(i: number, strand: number): Point {
    const angle = i * Math.PI / 8 + strand * Math.PI + turn;
    const z = Math.sin(angle);
    const x = i * step;
    return {
      x: width / 2 + x + radius * z * 0.28,
      y: height / 2 + radius * Math.cos(angle) - x * height * 0.29 / width,
      z,
    };
  }

  const sphereSize = (z: number) => radius * (0.147 + z * 0.038);

  function join(a: Point, b: Point, thin: boolean) {
    // Do not render a bond through a nearer sphere at the ends of the strand.
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const lead = sphereSize(a.z) * 0.91, tail = sphereSize(b.z) * 0.91;
    if (length <= lead + tail) return;
    const dx = (b.x - a.x) / length, dy = (b.y - a.y) / length;
    const depth = (a.z + b.z) / 2;
    parts.push({depth: depth - 0.12, paint: () => {
      ctx.beginPath();
      ctx.moveTo(a.x + lead * dx, a.y + lead * dy);
      ctx.lineTo(b.x - tail * dx, b.y - tail * dy);
      ctx.lineCap = "round";
      ctx.lineWidth = radius * (thin ? 0.048 : 0.11);
      ctx.strokeStyle = thin ? "#62535d" : "#92404c";
      ctx.stroke();
      ctx.lineWidth *= 0.27;
      ctx.strokeStyle = "rgba(255,245,240,.62)";
      ctx.stroke();
    }});
  }

  function sphere({x,y,z}: Point, red: boolean) {
    const r = sphereSize(z);
    parts.push({depth: z, paint: () => {
      const light = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, 0, x, y, r);
      light.addColorStop(0, "#ffffff");
      light.addColorStop(0.17, red ? "#ffaea3" : "#fff4ee");
      light.addColorStop(0.46, red ? "#ef3543" : "#b3bac7");
      light.addColorStop(0.84, red ? "#68071b" : "#424755");
      light.addColorStop(1, red ? "#fa5961" : "#e6d6d5");
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = light;
      ctx.fill();
    }});
  }

  for (let i = -count; i <= count; i++) {
    const a = point(i, 0), b = point(i, 1);
    join(a, b, true);
    join(a, point(i + 1, 0), false);
    join(b, point(i + 1, 1), false);
    sphere(a, true);
    sphere(b, false);
  }
  for (const part of parts.sort((a,b) => a.depth - b.depth)) {
    ctx.globalAlpha = Math.min(1, 0.79 + part.depth * 0.26);
    part.paint();
  }
  ctx.globalAlpha = 1;
}

export function NetworkCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce), (prefers-reduced-data: reduce)");
    const supported = "ResizeObserver" in window && "IntersectionObserver" in window;
    const start = performance.now();
    let frame = 0;
    let scrollTurn = 0;
    let visible = true;
    let width = 0;
    let height = 0;
    const draw = () => {
      frame = 0;
      if (!visible || !width || !height) return;
      const still = !supported || media.matches;
      const progress = still ? 1 : Math.min(1, (performance.now() - start) / 2200);
      // Rotate the projected helix itself as it leaves the viewport. Once the
      // entrance finishes, only a visible scroll or a resize can request paint.
      drawHelix(ctx, width, height, 0.55 - 1.6 * (1 - progress) ** 3 + (still ? 0 : scrollTurn));
      if (progress < 1) frame = requestAnimationFrame(draw);
    };
    const scroll = () => {
      if (!visible || media.matches) return;
      const next = Math.max(0, Math.min(1, window.scrollY / Math.max(1, window.innerHeight))) * 0.88;
      if (next === scrollTurn) return;
      scrollTurn = next;
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const refresh = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (!visible) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (supported) scroll();
      if (!frame) draw();
    };
    if (!supported) {
      refresh();
      return;
    }
    const resize = new ResizeObserver(refresh);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      refresh();
    });
    resize.observe(canvas);
    observer.observe(canvas);
    media.addEventListener("change", refresh);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      media.removeEventListener("change", refresh);
      window.removeEventListener("scroll", scroll);
    };
  }, []);
  return <div className="network-canvas" aria-hidden="true"><canvas ref={ref} /></div>;
}
