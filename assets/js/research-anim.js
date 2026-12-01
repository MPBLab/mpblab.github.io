/*
 * Field animations for the MPB Lab website (homepage cards, Research page, area pages).
 * Each <canvas data-anim="..."> gets a small live simulation of its field's mathematics:
 *
 *   plasma-waves              two KdV solitons colliding and passing through each other (exact 2-soliton solution)
 *   evolution-equations       KdV soliton fission: the hump 12 sech^2 x splits into three solitons (exact 3-soliton solution)
 *   mathematical-biology      SIR epidemic: a population grid catching the infection, with labelled S, I, R curves
 *   relativistic-astrophysics light rays bent by a compact star (Schwarzschild photon paths), straight paths dashed
 *   control-systems           a controlled pendulum: trajectories flow down Lyapunov level sets to rest
 *
 * Colours follow the site's "Bore" palette. Animations run only while visible and
 * show a still frame for visitors who prefer reduced motion.
 */
(function () {
  "use strict";

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var BG = "#16292b";
  var C = { teal: "#4f8f86", tealLight: "#8cc2b6", silt: "#b08d57", sand: "#e9d9b8", foam: "#f4f6f2", deep: "#1f3d40", mid: "#2f6463" };

  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")";
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function label(c, text, x, y, size, color, align, weight) {
    c.font = (weight || 500) + " " + size + "px Archivo, system-ui, sans-serif";
    c.textAlign = align || "left"; c.textBaseline = "alphabetic";
    c.fillStyle = color; c.fillText(text, x, y);
  }
  function fs(w, k) { return Math.max(10, Math.min(15, w / (k || 34))); }


  /* ---------- 1. KdV two-soliton collision ---------- */
  function plasma() {
    var k1 = 1.25, k2 = 0.8, lnA = 2 * Math.log((k1 - k2) / (k1 + k2)), T = 11, t = -T;
    function lnTau(x, tt) {
      var e1 = k1 * x - k1 * k1 * k1 * tt, e2 = k2 * x - k2 * k2 * k2 * tt, e3 = lnA + e1 + e2;
      var m = Math.max(0, e1, e2, e3);
      return m + Math.log(Math.exp(-m) + Math.exp(e1 - m) + Math.exp(e2 - m) + Math.exp(e3 - m));
    }
    function u(x, tt) { var h = 0.04; return 2 * (lnTau(x + h, tt) - 2 * lnTau(x, tt) + lnTau(x - h, tt)) / (h * h); }
    var umax = k1 * k1 / 2;
    function curve(c, w, h, tt, base, amp, n) {
      c.beginPath();
      for (var i = 0; i <= n; i++) {
        var x = -22 + 44 * i / n, px = w * i / n, py = base - amp * u(x, tt) / umax;
        if (i) c.lineTo(px, py); else c.moveTo(px, py);
      }
    }
    return {
      step: function (dt) { t += dt * 1.9; if (t > T) t = -T; },
      draw: function (c, w, h) {
        var n = Math.min(260, Math.round(w / 1.6)), amp = h * 0.5;
        // earlier moments, stacked behind (a space-time "waterfall")
        for (var j = 9; j >= 1; j--) {
          var base = h * 0.84 - j * h * 0.045;
          curve(c, w, h, t - j * 0.75, base, amp * 0.92, n);
          c.strokeStyle = rgba(C.tealLight, 0.34 - j * 0.032); c.lineWidth = 1.1; c.stroke();
        }
        var b0 = h * 0.84;
        curve(c, w, h, t, b0, amp, n);
        c.lineTo(w, h); c.lineTo(0, h); c.closePath();
        var g = c.createLinearGradient(0, b0 - amp, 0, h);
        g.addColorStop(0, rgba(C.silt, 0.55)); g.addColorStop(0.55, rgba(C.mid, 0.35)); g.addColorStop(1, rgba(C.deep, 0.1));
        c.fillStyle = g; c.fill();
        curve(c, w, h, t, b0, amp, n);
        c.save(); c.shadowColor = rgba(C.sand, 0.8); c.shadowBlur = 10;
        c.strokeStyle = C.foam; c.lineWidth = 2.2; c.stroke(); c.restore();
      }
    };
  }

  /* ---------- 2. KdV soliton fission: one hump becomes three solitons ---------- */
  function evolution() {
    // Exact 3-soliton solution of u_t + 6 u u_x + u_xxx = 0 that equals 12 sech^2(x) at t = 0.
    var k = [1, 2, 3], ph = [Math.log(6), Math.log(15), Math.log(10)], A = {}, t = 0, hold = 0, T = 0.62;
    function pair(i, j) { var r = (k[i] - k[j]) / (k[i] + k[j]); return r * r; }
    A["01"] = pair(0, 1); A["02"] = pair(0, 2); A["12"] = pair(1, 2);
    function lnTau(x, tt) {
      var th = [0, 1, 2].map(function (i) { return 2 * k[i] * x - 8 * k[i] * k[i] * k[i] * tt + ph[i]; });
      var terms = [0, th[0], th[1], th[2], Math.log(A["01"]) + th[0] + th[1], Math.log(A["02"]) + th[0] + th[2],
                   Math.log(A["12"]) + th[1] + th[2], Math.log(A["01"] * A["02"] * A["12"]) + th[0] + th[1] + th[2]];
      var m = Math.max.apply(null, terms), s = 0;
      for (var q = 0; q < terms.length; q++) s += Math.exp(terms[q] - m);
      return m + Math.log(s);
    }
    function u(x, tt) { var h = 0.02; return 2 * (lnTau(x + h, tt) - 2 * lnTau(x, tt) + lnTau(x - h, tt)) / (h * h); }
    var X0 = -4, X1 = 25;
    return {
      step: function (dt) {
        if (t >= T) { hold += dt; if (hold > 2.2) { t = 0; hold = 0; } return; }
        if (t === 0 && hold < 1.2) { hold += dt; return; }
        if (t === 0) hold = 0;
        t = Math.min(T, t + dt * 0.1);
      },
      draw: function (c, w, h) {
        var n = Math.min(320, Math.round(w / 1.3)), base = h * 0.86, amp = h * 0.58 / 18, f = fs(w);
        function px(x) { return w * (x - X0) / (X1 - X0); }
        c.strokeStyle = rgba(C.foam, 0.18); c.lineWidth = 1;
        c.beginPath(); c.moveTo(0, base + 0.5); c.lineTo(w, base + 0.5); c.stroke();
        // the starting hump, dashed
        c.setLineDash([5, 5]); c.beginPath();
        for (var i = 0; i <= n; i++) {
          var x = X0 + (X1 - X0) * i / n, y = base - amp * 12 / Math.pow(Math.cosh(x), 2);
          if (i) c.lineTo(px(x), y); else c.moveTo(px(x), y);
        }
        c.strokeStyle = rgba(C.tealLight, 0.55); c.lineWidth = 1.3; c.stroke(); c.setLineDash([]);
        // the solution now
        c.beginPath();
        for (i = 0; i <= n; i++) {
          x = X0 + (X1 - X0) * i / n; y = base - amp * u(x, t);
          if (i) c.lineTo(px(x), y); else c.moveTo(px(x), y);
        }
        c.lineTo(w, base); c.lineTo(0, base); c.closePath();
        var g = c.createLinearGradient(0, base - amp * 18, 0, base);
        g.addColorStop(0, rgba(C.silt, 0.6)); g.addColorStop(1, rgba(C.mid, 0.15));
        c.fillStyle = g; c.fill();
        c.beginPath();
        for (i = 0; i <= n; i++) {
          x = X0 + (X1 - X0) * i / n; y = base - amp * u(x, t);
          if (i) c.lineTo(px(x), y); else c.moveTo(px(x), y);
        }
        c.save(); c.shadowColor = rgba(C.sand, 0.8); c.shadowBlur = 8; c.strokeStyle = C.foam; c.lineWidth = 2.2; c.stroke(); c.restore();
        // labels
        label(c, "KdV equation: one hump splits into three solitons", 12, f + 8, f, C.sand, "left", 600);
        label(c, "taller solitons travel faster", 12, 2 * f + 14, f * 0.92, rgba(C.foam, 0.75));
        label(c, "dashed: starting shape", px(-3.6), base - amp * 13, f * 0.85, rgba(C.tealLight, 0.9));
        label(c, "t = " + t.toFixed(2), w - 12, f + 8, f * 0.85, rgba(C.foam, 0.6), "right");
      }
    };
  }

  /* ---------- 3. SIR epidemic: a population grid and the S, I, R curves ---------- */
  function biology() {
    // Classic SIR model, R0 = 2.5. Each person's infection and recovery times follow the model's curves;
    // people closer to the first case are infected earlier, so the outbreak spreads outward.
    var cols = 16, rows = 10, N = cols * rows, beta = 0.5, gamma = 0.2, D = 60, steps = 600;
    var S = [], I = [], R = [], order = [], tInf = [], tRec = [], day = 0, hold = 0;
    (function solve() {
      var s0 = 1 - 1 / N, i0 = 1 / N, r0 = 0, dt = D / steps;
      for (var k = 0; k <= steps; k++) {
        S.push(s0); I.push(i0); R.push(r0);
        for (var q = 0; q < 10; q++) {
          var inf = beta * s0 * i0 * dt / 10, rec = gamma * i0 * dt / 10;
          s0 -= inf; i0 += inf - rec; r0 += rec;
        }
      }
    })();
    function timeWhen(arr, level, rising) {
      for (var k = 0; k < arr.length; k++) if (rising ? arr[k] >= level : arr[k] <= level) return k * D / steps;
      return Infinity;
    }
    function reset() {
      var sx = Math.floor(rnd(3, cols - 3)), sy = Math.floor(rnd(2, rows - 2)), people = [];
      for (var i = 0; i < N; i++) {
        var x = i % cols, y = Math.floor(i / cols), d = Math.hypot(x - sx, (y - sy) * 1.1) + rnd(0, 1.6);
        people.push([d, i]);
      }
      people.sort(function (p, q) { return p[0] - q[0]; });
      order = people.map(function (p) { return p[1]; });
      tInf = new Array(N); tRec = new Array(N);
      order.forEach(function (idx, r) {
        tInf[idx] = r === 0 ? 0 : timeWhen(S, 1 - (r + 1) / N, false);
        tRec[idx] = timeWhen(R, (r + 1) / N, true);
      });
      day = 0; hold = 0;
    }
    reset();
    return {
      step: function (dt) {
        if (day >= D) { hold += dt; if (hold > 2.5) reset(); return; }
        day = Math.min(D, day + dt * 5);
      },
      draw: function (c, w, h) {
        var f = fs(w), gx0 = 12, gx1 = w * 0.42, gy0 = 2 * f + 18, gy1 = h - 12;
        var cw = (gx1 - gx0) / cols, ch = (gy1 - gy0) / rows, rad = Math.max(2, Math.min(cw, ch) * 0.3);
        label(c, "SIR epidemic model (R₀ = 2.5)", 12, f + 8, f, C.sand, "left", 600);
        label(c, "day " + Math.floor(day), 12, 2 * f + 12, f * 0.9, rgba(C.foam, 0.7));
        for (var i = 0; i < N; i++) {
          var x = gx0 + (i % cols + 0.5) * cw, y = gy0 + (Math.floor(i / cols) + 0.5) * ch;
          var st = day < tInf[i] ? 0 : (day < tRec[i] ? 1 : 2);
          c.beginPath(); c.arc(x, y, st === 1 ? rad * 1.25 : rad, 0, 6.283);
          if (st === 1) { c.save(); c.shadowColor = C.sand; c.shadowBlur = 8; c.fillStyle = C.sand; c.fill(); c.restore(); }
          else { c.fillStyle = st === 0 ? C.tealLight : rgba(C.foam, 0.22); c.fill(); }
        }
        // chart
        var ax0 = w * 0.47, ax1 = w - 14 - 6.4 * f, ay0 = gy0 + 4, ay1 = h - f - 14;
        c.strokeStyle = rgba(C.foam, 0.35); c.lineWidth = 1;
        c.beginPath(); c.moveTo(ax0, ay0); c.lineTo(ax0, ay1); c.lineTo(ax1, ay1); c.stroke();
        label(c, "days", ax1, ay1 + f + 4, f * 0.8, rgba(C.foam, 0.55), "right");
        label(c, "share of people", ax0, ay0 - 6, f * 0.8, rgba(C.foam, 0.55));
        var kmax = Math.round(day / D * steps), tags = [];
        [[S, C.tealLight, "Susceptible", 1.8], [I, C.sand, "Infected", 2.6], [R, rgba(C.foam, 0.6), "Recovered", 1.8]].forEach(function (sp) {
          c.beginPath();
          for (var k = 0; k <= kmax; k++) {
            var x = ax0 + (ax1 - ax0) * k / steps, y = ay1 - (ay1 - ay0) * sp[0][k];
            if (k) c.lineTo(x, y); else c.moveTo(x, y);
          }
          c.strokeStyle = sp[1]; c.lineWidth = sp[3]; c.stroke();
          var ex = ax0 + (ax1 - ax0) * kmax / steps, ey = ay1 - (ay1 - ay0) * sp[0][kmax];
          c.beginPath(); c.arc(ex, ey, 3, 0, 6.283); c.fillStyle = sp[1]; c.fill();
          tags.push({ x: ex, y: ey, ty: ey + f * 0.35, col: sp[1], text: sp[2] });
        });
        tags.sort(function (p, q) { return p.ty - q.ty; });           // keep the labels from overlapping
        for (var q = 1; q < tags.length; q++) if (tags[q].ty - tags[q - 1].ty < f * 1.15) tags[q].ty = tags[q - 1].ty + f * 1.15;
        tags.forEach(function (tg) { label(c, tg.text, tg.x + 8, tg.ty, f * 0.85, tg.col, "left", 600); });
      }
    };
  }

  /* ---------- 4. Light bent by a compact star ---------- */
  function astro() {
    // Photon paths in the Schwarzschild spacetime (units G = c = M = 1). The orbit equation
    // u'' + u = 3u^2 is the same as motion under a radial pull 3h^2/r^4, which we integrate.
    var Rstar = 3.6, X0 = 30, rays = [], t = 0;
    [-11, -8.5, -6.6, -5.0, -3.2, -1.2, 1.2, 3.2, 5.0, 6.6, 8.5, 11].forEach(function (b) {
      var x = -X0, y = b, vx = 1, vy = 0, hh = x * vy - y * vx, pts = [[x, y]], hit = false, ds = 0.02;
      for (var i = 0; i < 6000; i++) {
        var r2 = x * x + y * y, r = Math.sqrt(r2), g = -3 * hh * hh / (r2 * r2 * r);
        vx += g * x * ds; vy += g * y * ds; x += vx * ds; y += vy * ds;
        if (i % 4 === 0) pts.push([x, y]);
        if (r < Rstar) { hit = true; break; }
        if (x > X0 || Math.abs(y) > 40) break;
      }
      var len = 0; for (i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      rays.push({ b: b, pts: pts, hit: hit, len: len, phase: Math.random() });
    });
    function at(ray, s) {
      var acc = 0;
      for (var i = 1; i < ray.pts.length; i++) {
        var seg = Math.hypot(ray.pts[i][0] - ray.pts[i - 1][0], ray.pts[i][1] - ray.pts[i - 1][1]);
        if (acc + seg >= s) { var f = (s - acc) / seg; return [ray.pts[i - 1][0] + f * (ray.pts[i][0] - ray.pts[i - 1][0]), ray.pts[i - 1][1] + f * (ray.pts[i][1] - ray.pts[i - 1][1]), i]; }
        acc += seg;
      }
      var L = ray.pts[ray.pts.length - 1]; return [L[0], L[1], ray.pts.length - 1];
    }
    return {
      step: function (dt) { t += dt; },
      draw: function (c, w, h) {
        var f = fs(w), S = Math.min(w / 46, h / 31), cx = w / 2, cy = h / 2 + f * 1.1;
        function P(p) { return [cx + S * p[0], cy - S * p[1]]; }
        // straight paths (no gravity), dashed, for two rays on each side
        c.setLineDash([4, 5]); c.strokeStyle = rgba(C.foam, 0.28); c.lineWidth = 1;
        [-6.6, 6.6, -8.5, 8.5].forEach(function (b) { c.beginPath(); c.moveTo(0, cy - S * b); c.lineTo(w, cy - S * b); c.stroke(); });
        c.setLineDash([]);
        rays.forEach(function (ray) {
          c.beginPath();
          ray.pts.forEach(function (p, i) { var q = P(p); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); });
          c.strokeStyle = ray.hit ? rgba(C.silt, 0.35) : rgba(C.tealLight, 0.5); c.lineWidth = 1.3; c.stroke();
          // a pulse of light travelling along the ray
          var speed = 11, s = ((t * speed / ray.len + ray.phase) % 1) * ray.len;
          var head = at(ray, s), tail = at(ray, Math.max(0, s - 6));
          var a = P([head[0], head[1]]), bq = P([tail[0], tail[1]]);
          var g = c.createLinearGradient(bq[0], bq[1], a[0], a[1]);
          g.addColorStop(0, rgba(C.sand, 0)); g.addColorStop(1, rgba(C.foam, 0.95));
          c.beginPath(); c.moveTo(bq[0], bq[1]);
          for (var i = tail[2]; i < head[2]; i++) { var q = P(ray.pts[i]); c.lineTo(q[0], q[1]); }
          c.lineTo(a[0], a[1]); c.strokeStyle = g; c.lineWidth = 2.4; c.stroke();
        });
        var R = S * Rstar, gr = c.createRadialGradient(cx, cy, 0, cx, cy, R * 1.6);
        gr.addColorStop(0, C.foam); gr.addColorStop(0.35, C.sand); gr.addColorStop(0.62, C.silt); gr.addColorStop(0.63, rgba(C.silt, 0.35)); gr.addColorStop(1, rgba(C.silt, 0));
        c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, R * 1.6, 0, 6.283); c.fill();
        label(c, "Gravity of a compact star bends light", 12, f + 8, f, C.sand, "left", 600);
        label(c, "dashed: straight paths without gravity", 12, 2 * f + 14, f * 0.9, rgba(C.foam, 0.72));
        label(c, "rays passing too close are captured", w - 12, h - 10, f * 0.85, rgba(C.sand, 0.8), "right");
      }
    };
  }

  /* ---------- 5. Controlled pendulum over Lyapunov level sets ---------- */
  function control() {
    var k = 0.55, P = [], bg = null, bw = 0, bh = 0;
    var XR = 2 * Math.PI, YR = 3.6;
    function f(x, y) { return [y, -Math.sin(x) - k * y]; }
    function spawn() { return { x: rnd(-XR, XR), y: rnd(-YR, YR), pts: [], age: 0 }; }
    for (var i = 0; i < 46; i++) { var p = spawn(); p.age = rnd(0, 6); P.push(p); }
    function backdrop(w, h) {
      bg = document.createElement("canvas"); bg.width = w; bg.height = h; bw = w; bh = h;
      var g = bg.getContext("2d"), img = g.createImageData(w, h), d = img.data;
      for (var py = 0; py < h; py++) for (var px = 0; px < w; px++) {
        var x = -XR + 2 * XR * px / w, y = YR - 2 * YR * py / h;
        var V = 1 - Math.cos(x) + 0.5 * y * y, band = Math.floor(V * 3), fr = V * 3 - band;
        var lv = Math.max(0, 1 - V / 7) * (0.86 + 0.14 * (1 - fr)), o = 4 * (py * w + px);
        d[o] = 0x16 + (0x2f - 0x16) * lv;
        d[o + 1] = 0x29 + (0x64 - 0x29) * lv;
        d[o + 2] = 0x2b + (0x63 - 0x2b) * lv;
        d[o + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }
    return {
      step: function (dt) {
        P.forEach(function (p, i) {
          var sub = 4, hs = dt * 1.6 / sub;
          for (var s = 0; s < sub; s++) { var v = f(p.x, p.y); p.x += v[0] * hs; p.y += v[1] * hs; }
          if (p.x > Math.PI * 2.02) p.x -= 2 * Math.PI * 2; if (p.x < -Math.PI * 2.02) p.x += 2 * Math.PI * 2;
          p.pts.push([p.x, p.y]); if (p.pts.length > 60) p.pts.shift();
          p.age += dt;
          if (p.age > 9 || (Math.abs(p.y) < 0.03 && p.age > 3)) P[i] = spawn();
        });
      },
      draw: function (c, w, h) {
        var W = Math.max(60, Math.round(w / 2)), H = Math.max(40, Math.round(h / 2));
        if (!bg || bw !== W || bh !== H) backdrop(W, H);
        c.imageSmoothingEnabled = true; c.drawImage(bg, 0, 0, w, h);
        function sx(x) { return (x + XR) / (2 * XR) * w; }
        function sy(y) { return (YR - y) / (2 * YR) * h; }
        P.forEach(function (p) {
          var n = p.pts.length;
          for (var i = 1; i < n; i++) {
            if (Math.abs(p.pts[i][0] - p.pts[i - 1][0]) > 1) continue;
            c.beginPath(); c.moveTo(sx(p.pts[i - 1][0]), sy(p.pts[i - 1][1])); c.lineTo(sx(p.pts[i][0]), sy(p.pts[i][1]));
            c.strokeStyle = rgba(C.sand, 0.06 + 0.7 * i / n); c.lineWidth = 1.5; c.stroke();
          }
          c.beginPath(); c.arc(sx(p.x), sy(p.y), 2.2, 0, 6.283); c.fillStyle = C.foam; c.fill();
        });
        [-2 * Math.PI, 0, 2 * Math.PI].forEach(function (x0) {
          c.beginPath(); c.arc(sx(x0), sy(0), 6, 0, 6.283); c.fillStyle = C.silt; c.fill();
          c.lineWidth = 2; c.strokeStyle = C.foam; c.stroke();
        });
      }
    };
  }

  var MAKERS = {
    "plasma-waves": plasma, "evolution-equations": evolution, "mathematical-biology": biology,
    "relativistic-astrophysics": astro, "control-systems": control
  };

  var scenes = [];
  document.querySelectorAll("canvas[data-anim]").forEach(function (cv) {
    var make = MAKERS[cv.getAttribute("data-anim")];
    if (!make || !cv.getContext) return;
    scenes.push({ cv: cv, ctx: cv.getContext("2d"), sim: make(), visible: false, w: 0, h: 0 });
  });
  if (!scenes.length) return;

  function size(s) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    s.w = s.cv.clientWidth; s.h = s.cv.clientHeight;
    s.cv.width = Math.round(s.w * dpr); s.cv.height = Math.round(s.h * dpr);
    s.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function paint(s) {
    s.ctx.fillStyle = BG; s.ctx.fillRect(0, 0, s.w, s.h);
    s.sim.draw(s.ctx, s.w, s.h);
  }
  scenes.forEach(function (s) {
    size(s);
    if (reduce) for (var i = 0; i < 150; i++) s.sim.step(1 / 30);   // a representative still frame
    paint(s);
  });

  if (!reduce) {
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { scenes.forEach(function (s) { if (s.cv === e.target) s.visible = e.isIntersecting; }); });
      }, { rootMargin: "100px" });
      scenes.forEach(function (s) { io.observe(s.cv); });
    } else { scenes.forEach(function (s) { s.visible = true; }); }
    var last = null;
    (function frame(ts) {
      var dt = last === null ? 0 : Math.min(0.05, (ts - last) / 1000); last = ts;
      if (!document.hidden) scenes.forEach(function (s) { if (s.visible) { s.sim.step(dt); paint(s); } });
      requestAnimationFrame(frame);
    })(performance.now());
  }

  var timer;
  window.addEventListener("resize", function () {
    clearTimeout(timer);
    timer = setTimeout(function () { scenes.forEach(function (s) { size(s); paint(s); }); }, 150);
  });
})();
