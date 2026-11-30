(function () {
  "use strict";

  const base = document.getElementById("sceneCanvas");
  const canvas = document.getElementById("waterCanvas");
  if (!base || !canvas) return;
  const ctx = canvas.getContext("2d");

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let W = 0;
  let H = 0;
  let k = 1;
  let seed = 7311;

  const rnd = () => {
    seed = (seed * 1103515245 + 12345) >>> 0;
    return seed / 4294967296;
  };
  const rr = (a, b) => a + (b - a) * rnd();

  const PADS = [
    [0.1, 0.87, 30, 11], [0.18, 0.92, 24, 9], [0.26, 0.84, 19, 8],
    [0.33, 0.95, 26, 9], [0.41, 0.89, 22, 8], [0.49, 0.97, 28, 10],
    [0.56, 0.87, 20, 8], [0.64, 0.94, 24, 9], [0.71, 0.86, 18, 7],
    [0.78, 0.96, 27, 10], [0.85, 0.88, 21, 8], [0.92, 0.95, 24, 9],
    [0.97, 0.86, 18, 7], [0.6, 0.79, 16, 6], [0.46, 0.82, 14, 6]
  ].map(([x, y, rx, ry]) => {
    const s = rr(0.72, 1.4);
    return {
      x: x + rr(-0.012, 0.012),
      y: y + rr(-0.012, 0.012),
      rx: rx * s,
      ry: ry * s,
      rot: rr(-0.3, 0.3),
      ph: rr(0, Math.PI * 2),
      fa: rr(0.00016, 0.0003),
      fb: rr(0.0004, 0.0007),
      fr: rr(0.0002, 0.00045),
      col: ["#5f7f5e", "#6c8a63", "#557554"][(rnd() * 3) | 0],
      blossom: rnd() > 0.5
    };
  });

  const FISH = [];
  for (let i = 0; i < 7; i++) {
    FISH.push({
      x: rr(0, 1),
      y: rr(0.78, 0.98),
      dir: rnd() > 0.5 ? 1 : -1,
      speed: rr(0.0018, 0.005),
      size: rr(0.6, 1.75),
      ph: rr(0, Math.PI * 2),
      fy: rr(0.00016, 0.00034),
      amp: rr(0.007, 0.022),
      ff: rr(0.0002, 0.00045),
      fph: rr(0, Math.PI * 2),
      depth: rr(0, 1)
    });
  }

  const STREAKS = [];
  for (let i = 0; i < 110; i++) {
    STREAKS.push({
      x: rr(-0.05, 1.05),
      y: rr(0.705, 1.0),
      len: rr(0.015, 0.075),
      spd: rr(0.0012, 0.0045),
      ph: rr(0, Math.PI * 2),
      alpha: rr(0.05, 0.16),
      tilt: rr(-0.02, 0.02)
    });
  }

  const rings = [];

  function pondPath() {
    ctx.beginPath();
    ctx.moveTo(-0.02 * W, 0.725 * H);
    ctx.bezierCurveTo(0.18 * W, 0.706 * H, 0.34 * W, 0.716 * H, 0.5 * W, 0.722 * H);
    ctx.bezierCurveTo(0.68 * W, 0.728 * H, 0.84 * W, 0.708 * H, 1.02 * W, 0.7 * H);
    ctx.lineTo(1.02 * W, 1.02 * H);
    ctx.lineTo(-0.02 * W, 1.02 * H);
    ctx.closePath();
  }

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = base.clientWidth;
    H = base.clientHeight;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    k = Math.max(0.45, Math.min(1.25, W / 1440));
  }

  function gust(t) {
    return (
      0.55 +
      0.3 * Math.sin(t * 0.00021) +
      0.15 * Math.sin(t * 0.00067 + 1.7)
    );
  }

  function drawStreaks(t, g) {
    ctx.save();
    ctx.lineCap = "round";
    for (let i = 0; i < STREAKS.length; i++) {
      const s = STREAKS[i];
      const x = ((s.x + t * 0.000004 * s.spd * 900 + 2) % 1.1) * W;
      const y = s.y * H + Math.sin(t * 0.0009 + s.ph) * 1.6 * k;
      const len = s.len * W * (0.5 + g);
      ctx.globalAlpha = s.alpha * (0.45 + g * 0.75);
      ctx.strokeStyle = i % 3 === 0 ? "#f4f1e2" : "#dfeae4";
      ctx.lineWidth = (0.9 + (i % 4) * 0.35) * k;
      ctx.beginPath();
      ctx.moveTo(x - len / 2, y);
      ctx.quadraticCurveTo(x, y + s.tilt * H * 0.01, x + len / 2, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPads(t, g) {
    for (let i = 0; i < PADS.length; i++) {
      const p = PADS[i];
      const bob =
        (Math.sin(t * p.fa + p.ph) * 0.7 + Math.sin(t * p.fb + p.ph * 1.7) * 0.3) *
        5 * k * (0.6 + g * 0.5);
      const sway =
        (Math.sin(t * p.fa + p.ph * 2.3) * 0.6 + Math.sin(t * p.fb + p.ph) * 0.4) * 6.5 * k;
      const x = p.x * W + sway;
      const y = p.y * H + bob;
      const rot =
        p.rot +
        (Math.sin(t * p.fa + p.ph * 1.3) * 0.6 + Math.sin(t * p.fb + p.ph * 0.7) * 0.4) * 0.16;

      ctx.save();
      ctx.globalAlpha = 0.16 + 0.08 * Math.sin(t * p.fb + p.ph);
      ctx.strokeStyle = "#f1f2e4";
      ctx.lineWidth = 1.1 * k;
      ctx.beginPath();
      ctx.ellipse(x, y, p.rx * k * 1.45, p.ry * k * 1.55, rot, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.ellipse(x, y, p.rx * k, p.ry * k, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = "#446045";
      ctx.beginPath();
      ctx.ellipse(x + p.rx * k * 0.14, y + p.ry * k * 0.1, p.rx * k * 0.42, p.ry * k * 0.34, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (p.blossom) {
        const bx = x + p.rx * k * Math.sin(p.ph) * 0.4;
        const by = y - p.ry * k * 0.55 + Math.sin(t * 0.001 + p.ph) * 1.2 * k;
        ctx.save();
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = "#e2b0b5";
        ctx.beginPath();
        ctx.ellipse(bx, by, 4 * k, 3 * k, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawFish(t) {
    for (let i = 0; i < FISH.length; i++) {
      const f = FISH[i];
      const x = (f.x + f.dir * (t * 0.000004 * f.speed * 900)) % 1;
      const px = ((x + 1) % 1) * W;
      const py = (f.y + Math.sin(t * f.fy + f.ph) * f.amp) * H;
      const wig = Math.sin(t * 0.0022 + f.ph) * 0.13;
      const edge = Math.min(px / W, 1 - px / W);
      const fade = Math.max(0, Math.min(1, edge / 0.08));
      const vis = 0.5 + 0.5 * Math.sin(t * f.ff + f.fph);
      const a = (0.09 + 0.3 * vis) * fade;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(f.dir > 0 ? wig : Math.PI + wig);
      const L = 15 * k * f.size;
      const B = 4.6 * k * f.size;

      ctx.globalAlpha = a * 0.4;
      ctx.strokeStyle = "#eef2e6";
      ctx.lineWidth = 1.2 * k;
      ctx.beginPath();
      ctx.moveTo(-L * 0.9, -B * 0.5);
      ctx.lineTo(-L * 1.7, 0);
      ctx.lineTo(-L * 0.9, B * 0.5);
      ctx.stroke();

      ctx.globalAlpha = a * (0.85 + f.depth * 0.3);
      ctx.fillStyle = "#3d5a55";
      ctx.beginPath();
      ctx.ellipse(0, 0, L, B, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = a * 0.8;
      ctx.fillStyle = "#7f9a8f";
      ctx.beginPath();
      ctx.ellipse(L * 0.15, B * 0.25, L * 0.45, B * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = a * 1.15;
      ctx.fillStyle = "#314743";
      ctx.beginPath();
      ctx.moveTo(-L * 0.85, 0);
      ctx.lineTo(-L * 1.55, -B * 0.95);
      ctx.lineTo(-L * 1.55, B * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      if (f.y < 0.82) {
        ctx.save();
        ctx.globalAlpha = a * 0.5;
        ctx.strokeStyle = "#f0f2e4";
        ctx.lineWidth = 1 * k;
        ctx.beginPath();
        ctx.ellipse(px, py - 6 * k, 18 * k * f.size, 4.5 * k, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawRings(t) {
    if (!reduce && (t % 2600) < 26) {
      if (rings.length < 5) {
        rings.push({ x: rr(0.05, 0.95), y: rr(0.74, 0.96), born: t, r: 2, max: rr(18, 46) * k });
      }
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const g = rings[i];
      const age = (t - g.born) / 2100;
      if (age >= 1) {
        rings.splice(i, 1);
        continue;
      }
      const r = g.r + age * g.max;
      ctx.save();
      ctx.globalAlpha = 0.32 * (1 - age);
      ctx.strokeStyle = "#eef2e4";
      ctx.lineWidth = (1.6 - age) * k;
      ctx.beginPath();
      ctx.ellipse(g.x * W, g.y * H, r, r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  let raf = 0;
  function frame(now) {
    const t = now;
    const g = gust(t);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    pondPath();
    ctx.clip();
    drawStreaks(t, g);
    drawFish(t);
    drawPads(t, g);
    drawRings(t);
    ctx.restore();
    if (!reduce) raf = requestAnimationFrame(frame);
    else raf = 0;
  }

  function start() {
    resize();
    if (reduce) {
      frame(1200);
      return;
    }
    if (!raf) raf = requestAnimationFrame(frame);
  }

  let timer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      resize();
      if (reduce) frame(1200);
    }, 180);
  });

  document.addEventListener("visibilitychange", () => {
    if (reduce) return;
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else if (!raf) {
      raf = requestAnimationFrame(frame);
    }
  });

  start();
})();
