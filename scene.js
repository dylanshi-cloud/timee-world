(function () {
  "use strict";

  const canvas = document.getElementById("sceneCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  const PAL = {
    sky: ["#f1f0e5", "#eaeee3", "#e3eae0", "#dae4db", "#d1ddd5", "#e6e4d7"],
    cloud: ["#f8f3e6", "#f2eddf", "#ebe5d6", "#f7f1e3"],
    hedge: ["#9aae8b", "#8aa37d", "#a7b997", "#7f9a74", "#93a985"],
    hedgeDark: ["#6f8a64", "#7b966d", "#647f5c"],
    leaf: ["#5f7d57", "#6b8a5f", "#7a9a6c", "#89a878", "#98b585", "#6f8f7a"],
    leafDark: ["#46624a", "#526e51", "#3d5942", "#5b7753", "#4b6a63"],
    leafLight: ["#a8bd95", "#b7c9a5", "#93ad80", "#c2d1b0", "#c9d49b"],
    wall: ["#ece1c9", "#f1e7d2", "#e3d6bb", "#f6edda"],
    wallShadow: ["#cdbfa4", "#c3b498", "#d6c8ac"],
    roof: ["#8d95a2", "#7c8494", "#9aa1ad", "#6f7787"],
    meadow: ["#8fa87c", "#9bb387", "#7f9a70", "#a9bd94", "#b6c489"],
    bloom: ["#d3a09a", "#dfb2a9", "#c98f8c", "#e6c7be", "#d8a8a4"],
    cream: ["#ece0c8", "#f2e8d4", "#e2d4b8", "#f6efdd"],
    gold: ["#cdbb84", "#c2ae72", "#d9c893"],
    water: ["#a5c0b8", "#b3cac1", "#93b0a9", "#c0d1c8", "#8ba7a0"],
    pad: ["#5f7f5e", "#6c8a63", "#557554"]
  };

  const BARK = {
    near: ["#8b8473", "#948d7c", "#817a6a", "#9d9683"],
    nearDark: ["#766f61", "#807a6b", "#6b6558"],
    nearLight: ["#a9a28f", "#b3ac99"],
    mid: ["#948d7c", "#9e9786", "#8a8373"],
    midDark: ["#807a6c", "#8a8374"],
    midLight: ["#b0a997", "#b9b2a0"],
    far: ["#a19c8c", "#aaa595", "#979284"],
    farDark: ["#8d8879", "#969183"],
    farLight: ["#bcb7a6", "#c4bfae"]
  };

  let W = 0;
  let H = 0;
  let k = 1;
  let seed = 0;

  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const rr = (a, b) => a + (b - a) * rnd();
  const pick = (list) => list[(rnd() * list.length) | 0];
  const X = (v) => v * W;
  const Y = (v) => v * H;

  function dab(x, y, ang, len, w, col, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-len / 2, 0);
    ctx.quadraticCurveTo(0, rr(-len * 0.1, len * 0.1), len / 2, 0);
    ctx.stroke();
    ctx.restore();
  }

  function patch(x, y, ang, rx, ry, col, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.4, rx), Math.max(0.4, ry), ang, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function softFill(path, color, alpha, blur) {
    ctx.save();
    ctx.globalAlpha = alpha;
    if (blur) ctx.filter = "blur(" + blur + "px)";
    if (path instanceof Path2D) {
      ctx.fillStyle = color;
      ctx.fill(path);
    } else {
      ctx.beginPath();
      path();
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.restore();
  }

  function dabAround(path, box, n, palette, o) {
    for (let i = 0; i < n; i++) {
      let x = 0;
      let y = 0;
      let ok = false;
      for (let t = 0; t < 24 && !ok; t++) {
        x = rr(box[0], box[2]) * W;
        y = rr(box[1], box[3]) * H;
        ok = ctx.isPointInPath(path, x, y);
      }
      if (!ok) continue;
      dab(x, y, rr(o.a0, o.a1), rr(o.l0, o.l1) * k, rr(o.w0, o.w1) * k, pick(palette), rr(o.al0, o.al1));
    }
  }

  function dabIn(pathFn, box, n, palette, o) {
    ctx.save();
    ctx.beginPath();
    pathFn();
    ctx.clip();
    for (let i = 0; i < n; i++) {
      dab(
        rr(box[0], box[2]) * W,
        rr(box[1], box[3]) * H,
        rr(o.a0, o.a1),
        rr(o.l0, o.l1) * k,
        rr(o.w0, o.w1) * k,
        pick(palette),
        rr(o.al0, o.al1)
      );
    }
    ctx.restore();
  }

  function makeSpine(x0, y0, cx, cy, x1, y1, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      pts.push([
        (u * u * x0 + 2 * u * t * cx + t * t * x1) * W,
        (u * u * y0 + 2 * u * t * cy + t * t * y1) * H,
        t
      ]);
    }
    return pts;
  }

  function spineNormals(pts) {
    return pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1;
      return [-dy / l, dx / l];
    });
  }

  function spineStroke(pts, wb, wt, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    for (let i = 0; i < pts.length - 1; i++) {
      const t = (pts[i][2] + pts[i + 1][2]) / 2;
      ctx.lineWidth = Math.max(0.8, (wb + (wt - wb) * t) * k);
      ctx.beginPath();
      ctx.moveTo(pts[i][0], pts[i][1]);
      ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
      ctx.stroke();
    }
    ctx.restore();
  }

  function strokeSide(pts, nrms, wb, wt, side, ratio, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    for (let i = 0; i < pts.length - 1; i++) {
      const w0 = (wb + (wt - wb) * pts[i][2]) * k;
      const w1 = (wb + (wt - wb) * pts[i + 1][2]) * k;
      const lw = Math.max(0.7, (w0 + w1) * 0.5 * ratio);
      const o0 = side * (w0 * 0.5 - lw * 0.45);
      const o1 = side * (w1 * 0.5 - lw * 0.45);
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(pts[i][0] + nrms[i][0] * o0, pts[i][1] + nrms[i][1] * o0);
      ctx.lineTo(pts[i + 1][0] + nrms[i + 1][0] * o1, pts[i + 1][1] + nrms[i + 1][1] * o1);
      ctx.stroke();
    }
    ctx.restore();
  }

  function at(pts, t) {
    return pts[Math.max(0, Math.min(pts.length - 1, Math.round(t * (pts.length - 1))))];
  }

  function limb(x0, y0, cx, cy, x1, y1, wb, wt, pal, alpha, opt) {
    opt = opt || {};
    const span = Math.hypot((x1 - x0) * W, (y1 - y0) * H);
    const n = Math.max(10, Math.min(220, Math.round(span / (7 * k))));
    const pts = makeSpine(x0, y0, cx, cy, x1, y1, n);
    const nrms = spineNormals(pts);
    const foot = pts[0];

    if (opt.shadow) {
      ctx.save();
      ctx.globalAlpha = opt.shadow;
      ctx.fillStyle = "#5f6e50";
      ctx.beginPath();
      ctx.ellipse(foot[0] + wb * 0.5 * k, foot[1] + 2 * k, wb * 2.8 * k, wb * 0.9 * k, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    spineStroke(pts, wb, wt, pal.core[0], alpha);
    strokeSide(pts, nrms, wb, wt, 1, 0.32, pick(pal.dark), alpha * 0.5);
    strokeSide(pts, nrms, wb, wt, -1, 0.22, pick(pal.light), alpha * 0.42);

    for (let i = 1; i < pts.length - 1; i++) {
      if (rnd() > 0.6) continue;
      const w = (wb + (wt - wb) * pts[i][2]) * k;
      const sa = Math.atan2(pts[i + 1][1] - pts[i - 1][1], pts[i + 1][0] - pts[i - 1][0]);
      const j = rr(-0.3, 0.3) * w;
      const light = j < 0 && rnd() > 0.4;
      dab(
        pts[i][0] + nrms[i][0] * j,
        pts[i][1] + nrms[i][1] * j,
        sa + rr(-0.1, 0.1),
        rr(0.7, 1.6) * w,
        rr(0.12, 0.24) * w,
        light ? pick(pal.light) : pick(rnd() > 0.45 ? pal.core : pal.dark),
        rr(0.12, 0.32) * alpha
      );
    }

    if (opt.leaves) {
      const from = opt.crown || 0.62;
      const leafPal = opt.leafPal || PAL.leafDark;
      for (let i = 0; i < opt.leaves; i++) {
        let x;
        let y;
        if (i < opt.leaves * 0.45) {
          const q = pts[Math.round((from + (1 - from) * rnd()) * (pts.length - 1))];
          x = q[0] + rr(-2.4, 2.4) * wb * k;
          y = q[1] + rr(-1.5, 1.5) * wb * k;
        } else {
          const tip = pts[pts.length - 1];
          x = tip[0] + rr(-2.8, 2.8) * wb * k;
          y = tip[1] + rr(-2, 2) * wb * k;
        }
        dab(x, y, rr(-1, 1), rr(7, 20) * k, rr(3, 8) * k, pick(leafPal), rr(0.18, 0.45));
      }
    }

    return pts;
  }

  function canopyLeft() {
    const p = new Path2D();
    p.moveTo(X(-0.08), Y(0.64));
    p.bezierCurveTo(X(-0.02), Y(0.42), X(-0.03), Y(0.16), X(0.1), Y(0.06));
    p.bezierCurveTo(X(0.16), Y(0.0), X(0.27), Y(0.0), X(0.32), Y(0.1));
    p.bezierCurveTo(X(0.36), Y(0.18), X(0.32), Y(0.25), X(0.35), Y(0.33));
    p.bezierCurveTo(X(0.38), Y(0.42), X(0.33), Y(0.5), X(0.34), Y(0.55));
    p.bezierCurveTo(X(0.35), Y(0.6), X(0.27), Y(0.64), X(0.17), Y(0.64));
    p.closePath();
    return p;
  }

  function canopyRight() {
    const p = new Path2D();
    p.moveTo(X(1.07), Y(0.64));
    p.bezierCurveTo(X(0.97), Y(0.63), X(0.9), Y(0.52), X(0.905), Y(0.37));
    p.bezierCurveTo(X(0.91), Y(0.25), X(0.89), Y(0.16), X(0.93), Y(0.09));
    p.bezierCurveTo(X(0.97), Y(0.02), X(1.05), Y(0.03), X(1.07), Y(0.08));
    p.closePath();
    return p;
  }

  function pondPath() {
    ctx.beginPath();
    ctx.moveTo(X(-0.02), Y(0.725));
    ctx.bezierCurveTo(X(0.18), Y(0.706), X(0.34), Y(0.716), X(0.5), Y(0.722));
    ctx.bezierCurveTo(X(0.68), Y(0.728), X(0.84), Y(0.708), X(1.02), Y(0.7));
    ctx.lineTo(X(1.02), Y(1.02));
    ctx.lineTo(X(-0.02), Y(1.02));
    ctx.closePath();
  }

  function facadePath() {
    ctx.beginPath();
    ctx.rect(X(0.635), Y(0.345), X(0.225), Y(0.17));
    ctx.rect(X(0.685), Y(0.3), X(0.115), Y(0.215));
    ctx.rect(X(0.848), Y(0.325), X(0.045), Y(0.19));
  }

  function roofPath() {
    ctx.beginPath();
    ctx.moveTo(X(0.615), Y(0.352));
    ctx.lineTo(X(0.662), Y(0.262));
    ctx.lineTo(X(0.838), Y(0.262));
    ctx.lineTo(X(0.885), Y(0.352));
    ctx.closePath();
    ctx.moveTo(X(0.676), Y(0.352));
    ctx.lineTo(X(0.742), Y(0.228));
    ctx.lineTo(X(0.81), Y(0.352));
    ctx.closePath();
    ctx.moveTo(X(0.84), Y(0.352));
    ctx.lineTo(X(0.872), Y(0.28));
    ctx.lineTo(X(0.904), Y(0.352));
    ctx.closePath();
  }

  function sky() {
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.58);
    g.addColorStop(0, "#f6f1e4");
    g.addColorStop(0.5, "#e9ece2");
    g.addColorStop(1, "#d6e1d9");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 620; i++) {
      const y = Math.pow(rnd(), 1.4) * H * 0.58;
      dab(
        rnd() * W,
        y,
        rr(-0.03, 0.03),
        rr(40, 150) * k,
        rr(5, 12) * k,
        pick(y < H * 0.3 ? PAL.sky : ["#dbe5dc", "#d0ded6", "#e7e4d5"]),
        rr(0.1, 0.26)
      );
    }

    const clouds = [
      [0.24, 0.1, 0.24, 0.045],
      [0.56, 0.07, 0.19, 0.035],
      [0.79, 0.14, 0.2, 0.04],
      [0.4, 0.19, 0.15, 0.03]
    ];
    clouds.forEach(([cx, cy, rx, ry], ci) => {
      for (let i = 0; i < 110; i++) {
        const a = rnd() * Math.PI * 2;
        const r = Math.sqrt(rnd());
        patch(
          (cx + Math.cos(a) * rx * r) * W,
          (cy + Math.sin(a) * ry * r) * H,
          rr(-0.06, 0.06),
          rr(26, 70) * k * (ci === 0 ? 1.25 : 1),
          rr(9, 20) * k,
          pick(PAL.cloud),
          rr(0.1, 0.28)
        );
      }
    });
  }

  function distance() {
    softFill(
      () => ctx.rect(0, H * 0.47, W, H * 0.06),
      "#b9c7a9",
      0.55,
      10
    );
    for (let i = 0; i < 760; i++) {
      dab(
        rnd() * W,
        H * (0.455 + Math.pow(rnd(), 1.3) * 0.075),
        rr(-0.04, 0.04),
        rr(24, 90) * k,
        rr(5, 11) * k,
        pick(rnd() > 0.4 ? PAL.hedge : PAL.hedgeDark),
        rr(0.15, 0.4)
      );
    }
    for (let i = 0; i < 60; i++) {
      const cx = rr(0, 1);
      softFill(
        () => ctx.ellipse(X(cx), Y(0.475), rr(0.02, 0.05) * W, rr(0.02, 0.04) * H, 0, 0, Math.PI * 2),
        pick(PAL.hedgeDark),
        rr(0.2, 0.4),
        8
      );
    }
  }

  function chateau() {
    softFill(
      () => ctx.ellipse(X(0.755), Y(0.522), X(0.145), Y(0.016), 0, 0, Math.PI * 2),
      "#86956f",
      0.26,
      10
    );

    ctx.save();
    ctx.globalAlpha = 0.97;
    ctx.fillStyle = "#eee4cd";
    facadePath();
    ctx.fill();
    ctx.restore();

    dabIn(facadePath, [0.63, 0.29, 0.9, 0.52], 900, PAL.wall, {
      a0: -0.04, a1: 0.04, l0: 10, l1: 34, w0: 3, w1: 7, al0: 0.1, al1: 0.36
    });
    dabIn(() => ctx.rect(X(0.79), Y(0.33), X(0.145), Y(0.19)), [0.79, 0.33, 0.94, 0.52], 240, PAL.wallShadow, {
      a0: -0.04, a1: 0.04, l0: 10, l1: 30, w0: 3, w1: 6, al0: 0.06, al1: 0.2
    });

    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = "#a99b80";
    ctx.fillRect(X(0.63), Y(0.345), X(0.26), Y(0.012));
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.96;
    ctx.fillStyle = "#8b93a0";
    roofPath();
    ctx.fill();
    ctx.restore();

    dabIn(roofPath, [0.61, 0.15, 0.91, 0.36], 700, PAL.roof, {
      a0: -0.8, a1: 0.8, l0: 8, l1: 24, w0: 3, w1: 8, al0: 0.12, al1: 0.4
    });

    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = "#61666f";
    ctx.lineWidth = 2 * k;
    ctx.beginPath();
    ctx.moveTo(X(0.665), Y(0.263));
    ctx.lineTo(X(0.835), Y(0.263));
    ctx.stroke();
    ctx.restore();

    const chimneys = [[0.668, 0.238], [0.83, 0.238]];
    chimneys.forEach(([cx, cy]) => {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = "#7d8492";
      ctx.fillRect(X(cx), Y(cy), X(0.01), Y(0.032));
      ctx.restore();
    });

    const rows = [
      [0.385, 0.648, 0.838, 6, 0.82],
      [0.452, 0.648, 0.838, 6, 0.82],
      [0.352, 0.697, 0.79, 3, 0.9],
      [0.412, 0.697, 0.79, 3, 0.9],
      [0.472, 0.697, 0.79, 3, 0.9],
      [0.378, 0.856, 0.886, 1, 1],
      [0.443, 0.856, 0.886, 1, 1]
    ];
    rows.forEach(([y, x0, x1, n, sc]) => {
      for (let i = 0; i < n; i++) {
        const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
        ctx.save();
        ctx.globalAlpha = 0.5;
        const ww = 8 * k * sc;
        const wh = 16 * k * sc;
        ctx.fillStyle = "#f7f1e1";
        ctx.fillRect(X(x) - ww, Y(y) - wh / 2 - 2 * k * sc, ww * 2, wh + 4 * k * sc);
        ctx.fillStyle = "#4f4c43";
        ctx.fillRect(X(x) - ww / 2, Y(y) - wh / 2, ww, wh);
        ctx.fillStyle = "#e8e0cc";
        ctx.fillRect(X(x) - ww / 2, Y(y) - 1 * k, ww, 1.6 * k);
        ctx.fillStyle = "#a9aca0";
        ctx.fillRect(X(x) - ww - 3 * k * sc, Y(y) - wh / 2, 2.6 * k * sc, wh);
        ctx.fillRect(X(x) + ww + 0.4 * k * sc, Y(y) - wh / 2, 2.6 * k * sc, wh);
        ctx.restore();
      }
    });

    for (let i = 0; i < 90; i++) {
      patch(X(rr(0.63, 0.9)), Y(rr(0.35, 0.515)), rr(-0.2, 0.2), rr(2, 5) * k, rr(1.5, 3.5) * k, pick(PAL.wallShadow), rr(0.06, 0.2));
    }

    for (let i = 0; i < 320; i++) {
      const x = rr(0.62, 0.9) * W;
      const y = (0.512 + Math.pow(rnd(), 1.6) * 0.03) * H;
      dab(x, y, rr(-0.5, 0.5), rr(8, 24) * k, rr(3, 8) * k, pick(PAL.leafDark), rr(0.2, 0.55));
    }
    for (let i = 0; i < 40; i++) {
      const x = rr(0.62, 0.9) * W;
      const y = rr(0.51, 0.545) * H;
      patch(x, y, rr(-0.4, 0.4), rr(2, 5) * k, rr(1.5, 3.5) * k, pick(PAL.bloom), rr(0.3, 0.6));
    }
    for (let i = 0; i < 34; i++) {
      const x = rr(0.64, 0.885) * W;
      const y = rr(0.36, 0.5) * H;
      dab(x, y, rr(-1.4, -0.9), rr(6, 16) * k, rr(2, 4) * k, pick(PAL.leafDark), rr(0.15, 0.35));
      if (rnd() > 0.55) {
        patch(x + rr(-4, 4) * k, y + rr(-4, 4) * k, 0, rr(2, 3.6) * k, rr(1.4, 2.6) * k, pick(PAL.bloom), rr(0.4, 0.7));
      }
    }

    softFill(() => ctx.rect(X(0.6), Y(0.24), X(0.33), Y(0.29)), "#e7ece4", 0.06, 16);
  }

  function meadow() {
    const g = ctx.createLinearGradient(0, H * 0.49, 0, H * 0.73);
    g.addColorStop(0, "#a7bb91");
    g.addColorStop(1, "#8ba377");
    ctx.fillStyle = g;
    ctx.fillRect(0, H * 0.485, W, H * 0.245);

    for (let i = 0; i < 900; i++) {
      dab(
        rnd() * W,
        H * rr(0.49, 0.725),
        rr(-0.08, 0.08),
        rr(14, 52) * k,
        rr(3, 8) * k,
        pick(rnd() > 0.3 ? PAL.meadow : PAL.leafLight),
        rr(0.15, 0.45)
      );
    }
    for (let i = 0; i < 170; i++) {
      dab(
        rnd() * W,
        H * rr(0.5, 0.72),
        rr(-0.1, 0.1),
        rr(10, 34) * k,
        rr(2, 5) * k,
        pick(["#8f93a8", "#9aa0b4", "#c3b06a", "#cbbd79"]),
        rr(0.12, 0.3)
      );
    }

    const beds = [
      [0.16, 0.665, 0.155, 0.035, PAL.bloom, 460],
      [0.39, 0.678, 0.15, 0.032, PAL.cream, 380],
      [0.6, 0.668, 0.14, 0.032, PAL.gold, 320],
      [0.79, 0.662, 0.12, 0.03, PAL.cream, 260]
    ];
    beds.forEach(([cx, cy, rx, ry, pal, n]) => {
      for (let i = 0; i < n; i++) {
        const a = rnd() * Math.PI * 2;
        const r = Math.sqrt(rnd());
        patch(
          (cx + Math.cos(a) * rx * r) * W,
          (cy + Math.sin(a) * ry * r) * H,
          rr(-0.5, 0.5),
          rr(2.5, 8) * k,
          rr(1.8, 4.5) * k,
          pick(pal),
          rr(0.25, 0.7)
        );
      }
    });

    for (let i = 0; i < 260; i++) {
      patch(
        rnd() * W,
        H * rr(0.62, 0.71),
        rr(-0.4, 0.4),
        rr(1.6, 4) * k,
        rr(1.2, 2.6) * k,
        pick(rnd() > 0.5 ? PAL.leaf : PAL.leafLight),
        rr(0.2, 0.5)
      );
    }
  }

  function pond() {
    ctx.save();
    ctx.beginPath();
    pondPath();
    const g = ctx.createLinearGradient(0, H * 0.7, 0, H);
    g.addColorStop(0, "#bccfc6");
    g.addColorStop(0.5, "#a6c0b8");
    g.addColorStop(1, "#7d9c96");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();

    dabIn(pondPath, [-0.02, 0.69, 1.02, 1.02], 900, PAL.water, {
      a0: -0.02, a1: 0.02, l0: 40, l1: 160, w0: 4, w1: 10, al0: 0.1, al1: 0.3
    });

    for (let i = 0; i < 150; i++) {
      dab(
        rr(0.6, 1.02) * W,
        H * rr(0.72, 0.99),
        rr(-0.03, 0.03),
        rr(8, 34) * k,
        rr(2, 5) * k,
        pick(PAL.wall),
        rr(0.08, 0.24)
      );
    }
    for (let i = 0; i < 90; i++) {
      dab(
        rr(0, 0.34) * W,
        H * rr(0.73, 0.99),
        rr(-0.03, 0.03),
        rr(10, 40) * k,
        rr(2, 5) * k,
        pick(PAL.leaf),
        rr(0.08, 0.22)
      );
    }

    for (let i = 0; i < 260; i++) {
      dab(
        rnd() * W,
        H * rr(0.7, 0.99),
        rr(-0.02, 0.02),
        rr(20, 70) * k,
        rr(1.4, 3) * k,
        pick(["#e9ecdd", "#dbe4da", "#f1ebda"]),
        rr(0.08, 0.24)
      );
    }
    for (let i = 0; i < 120; i++) {
      dab(
        rnd() * W,
        H * rr(0.72, 0.99),
        rr(-0.02, 0.02),
        rr(30, 90) * k,
        rr(3, 7) * k,
        pick(["#8aa3b0", "#7d97a8", "#9db3bb"]),
        rr(0.06, 0.18)
      );
    }

    for (let i = 0; i < 220; i++) {
      const t = rnd();
      const x = t * W;
      const y = H * (0.725 - 0.02 * Math.sin(t * 7.5)) + rr(-0.012, 0.012) * H;
      dab(x, y, rr(-0.3, 0.3), rr(6, 18) * k, rr(2, 5) * k, pick(PAL.leafDark), rr(0.15, 0.4));
    }

  }

  function trees() {
    const barkFar = { core: BARK.far, dark: BARK.farDark, light: BARK.farLight };
    const barkMid = { core: BARK.mid, dark: BARK.midDark, light: BARK.midLight };
    const barkNear = { core: BARK.near, dark: BARK.nearDark, light: BARK.nearLight };
    let p;

    // 远树：细、淡、位置最高
    const leafMix = PAL.leaf.concat(PAL.leafDark);
    const far = limb(0.309, 0.635, 0.305, 0.5, 0.311, 0.315, 6, 2.5, barkFar, 0.62, {
      shadow: 0.07, leaves: 8, crown: 0.6, leafPal: leafMix
    });
    p = at(far, 0.6);
    limb(p[0] / W, p[1] / H, 0.33, 0.42, 0.345, 0.38, 2.4, 1.0, barkFar, 0.55, {
      leaves: 6, leafPal: leafMix
    });

    // 中树：居中偏左，高度中等
    const mid = limb(0.214, 0.69, 0.221, 0.45, 0.219, 0.185, 9, 4, barkMid, 0.7, {
      shadow: 0.1, leaves: 10, crown: 0.7, leafPal: leafMix
    });
    p = at(mid, 0.62);
    limb(p[0] / W, p[1] / H, 0.255, 0.32, 0.28, 0.27, 4, 1.7, barkMid, 0.62, {
      leaves: 10, leafPal: leafMix
    });

    // 近树：最粗，从画面左下角起
    const near = limb(0.058, 0.706, 0.05, 0.4, 0.062, 0.085, 15, 7, barkNear, 0.8, {
      shadow: 0.12, leaves: 12, crown: 0.78, leafPal: leafMix
    });
    p = at(near, 0.55);
    limb(p[0] / W, p[1] / H, 0.035, 0.3, 0.012, 0.24, 5.5, 2.2, barkNear, 0.72, {
      leaves: 10, leafPal: leafMix
    });
    p = at(near, 0.68);
    limb(p[0] / W, p[1] / H, 0.09, 0.22, 0.115, 0.165, 5, 2.0, barkNear, 0.72, {
      leaves: 8, leafPal: leafMix
    });

    softFill(canopyLeft(), "#7d976f", 0.26, 30);
    softFill(canopyRight(), "#718c67", 0.24, 30);

    dabAround(canopyLeft(), [-0.08, 0, 0.38, 0.66], 1450, PAL.leaf, {
      a0: -0.8, a1: 0.8, l0: 8, l1: 30, w0: 4, w1: 11, al0: 0.18, al1: 0.55
    });
    dabIn(
      () => ctx.ellipse(X(0.1), Y(0.18), X(0.15), Y(0.14), -0.15, 0, Math.PI * 2),
      [-0.05, 0.03, 0.25, 0.33],
      520,
      PAL.leafLight,
      { a0: -0.6, a1: 0.6, l0: 7, l1: 24, w0: 3, w1: 9, al0: 0.15, al1: 0.45 }
    );
    dabIn(
      () => ctx.ellipse(X(0.15), Y(0.5), X(0.17), Y(0.16), 0.12, 0, Math.PI * 2),
      [0, 0.33, 0.34, 0.67],
      560,
      PAL.leafDark,
      { a0: -0.7, a1: 0.7, l0: 9, l1: 28, w0: 4, w1: 11, al0: 0.16, al1: 0.48 }
    );

    dabAround(canopyLeft(), [0.02, 0.38, 0.28, 0.66], 240, PAL.leafDark, {
      a0: -0.15, a1: 0.15, l0: 10, l1: 32, w0: 3, w1: 8, al0: 0.22, al1: 0.5
    });

    for (let i = 0; i < 46; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * 0.17;
      patch((0.15 + Math.cos(a) * r * 1.3) * W, (0.22 + Math.sin(a) * r) * H, rr(-0.3, 0.3), rr(3, 9) * k, rr(2, 5) * k, pick(["#eef1e4", "#e6ece0"]), rr(0.25, 0.5));
    }
    for (let i = 0; i < 26; i++) {
      dab(rr(0.06, 0.16) * W, rr(0.5, 0.64) * H, rr(-0.2, 0.2), rr(18, 46) * k, rr(4, 8) * k, "#3d5942", rr(0.3, 0.55));
    }

    dabAround(canopyRight(), [0.88, 0, 1.08, 0.66], 820, PAL.leaf, {
      a0: -0.8, a1: 0.8, l0: 8, l1: 28, w0: 4, w1: 10, al0: 0.18, al1: 0.5
    });
    dabIn(
      () => ctx.ellipse(X(0.98), Y(0.14), X(0.1), Y(0.13), 0, 0, Math.PI * 2),
      [0.9, 0.02, 1.07, 0.28],
      260,
      PAL.leafLight,
      { a0: -0.6, a1: 0.6, l0: 7, l1: 22, w0: 3, w1: 8, al0: 0.12, al1: 0.4 }
    );
    dabIn(
      () => ctx.ellipse(X(1.0), Y(0.46), X(0.1), Y(0.18), 0.1, 0, Math.PI * 2),
      [0.91, 0.3, 1.07, 0.66],
      320,
      PAL.leafDark,
      { a0: -0.7, a1: 0.7, l0: 9, l1: 26, w0: 4, w1: 10, al0: 0.14, al1: 0.42 }
    );
  }

  function grain() {
    const tile = document.createElement("canvas");
    tile.width = 150;
    tile.height = 150;
    const tctx = tile.getContext("2d");
    const img = tctx.createImageData(150, 150);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 120 + ((rnd() * 110) | 0);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v - 8;
      img.data[i + 3] = 24;
    }
    tctx.putImageData(img, 0, 0);
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = ctx.createPattern(tile, "repeat");
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function paint() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    k = Math.max(0.45, Math.min(1.25, W / 1440));
    seed = 20261128;

    ctx.clearRect(0, 0, W, H);
    sky();
    distance();
    ctx.save();
    ctx.translate(X(-0.075), 0);
    chateau();
    ctx.restore();
    meadow();
    pond();
    trees();
    grain();
  }

  let timer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(paint, 180);
  });

  paint();
})();
