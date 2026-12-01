/*
 * Field animations for the MPB Lab website (homepage cards, Research page, area pages).
 * Each <canvas data-anim="..."> gets a small live simulation of its field's mathematics:
 *
 *   plasma-waves              two KdV solitons colliding and passing through each other (exact 2-soliton solution)
 *   evolution-equations       line solitons of the KP-II equation meeting in a moving resonant web (exact tau function)
 *   mathematical-biology      an SIR epidemic spreading person to person, with the S, I, R curves drawn live
 *   relativistic-astrophysics orbits around a compact star tracing rosettes (general-relativistic precession)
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

  /* ---------- 2. KP-II resonant soliton web ---------- */
  function evolution() {
    var ks = [-1.5, -0.7, 0.1, 0.6, 1.4], A = [[1, 1, 1, 0, 0], [0, 0, 1, 1, 1]], terms = [];
    for (var i = 0; i < 5; i++) for (var j = i + 1; j < 5; j++) {
      var d = A[0][i] * A[1][j] - A[0][j] * A[1][i];
      if (d) terms.push([d * (ks[j] - ks[i]), i, j]);
    }
    var t = -4, img = null, buf = null, umax = 0.9;
    var stops = [[0, [0x16, 0x29, 0x2b]], [0.18, [0x1f, 0x3d, 0x40]], [0.42, [0x2f, 0x64, 0x63]], [0.62, [0x4f, 0x8f, 0x86]], [0.8, [0xb0, 0x8d, 0x57]], [0.92, [0xe9, 0xd9, 0xb8]], [1, [0xf6, 0xf7, 0xf2]]];
    function cmap(v) {
      v = Math.max(0, Math.min(1, v));
      for (var s = 1; s < stops.length; s++) if (v <= stops[s][0]) {
        var a = stops[s - 1], b = stops[s], f = (v - a[0]) / (b[0] - a[0]);
        return [a[1][0] + (b[1][0] - a[1][0]) * f, a[1][1] + (b[1][1] - a[1][1]) * f, a[1][2] + (b[1][2] - a[1][2]) * f];
      }
      return stops[stops.length - 1][1];
    }
    function lnTau(x, y, tt) {
      var th = [], m = -1e9, s = 0, q;
      for (var i = 0; i < 5; i++) th.push(ks[i] * x + ks[i] * ks[i] * y - ks[i] * ks[i] * ks[i] * tt);
      for (q = 0; q < terms.length; q++) m = Math.max(m, th[terms[q][1]] + th[terms[q][2]]);
      for (q = 0; q < terms.length; q++) s += terms[q][0] * Math.exp(th[terms[q][1]] + th[terms[q][2]] - m);
      return m + Math.log(s);
    }
    return {
      step: function (dt) { t += dt * 0.55; if (t > 4) t = -4; },
      draw: function (c, w, h) {
        var gw = Math.max(80, Math.round(w / 2.5)), gh = Math.max(50, Math.round(gw * h / w));
        if (!buf || buf.width !== gw || buf.height !== gh) {
          buf = document.createElement("canvas"); buf.width = gw; buf.height = gh;
          img = buf.getContext("2d").createImageData(gw, gh);
        }
        var X = 20, Y = X * gh / gw, hx = 0.08, data = img.data;
        for (var py = 0; py < gh; py++) {
          var y = Y - 2 * Y * py / (gh - 1);
          for (var px = 0; px < gw; px++) {
            var x = -X + 2 * X * px / (gw - 1);
            var u = 2 * (lnTau(x + hx, y, t) - 2 * lnTau(x, y, t) + lnTau(x - hx, y, t)) / (hx * hx);
            var col = cmap(Math.pow(Math.max(0, u) / umax, 0.75)), o = 4 * (py * gw + px);
            data[o] = col[0]; data[o + 1] = col[1]; data[o + 2] = col[2]; data[o + 3] = 255;
          }
        }
        buf.getContext("2d").putImageData(img, 0, 0);
        c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
        c.drawImage(buf, 0, 0, w, h);
      }
    };
  }

  /* ---------- 3. SIR epidemic, person to person, with live curves ---------- */
  function biology() {
    var N = 160, P = [], hist = [], time = 0, rest = 0, beta = 1.45, radius = 0.045, recoverAfter = 3.6;
    function reset() {
      P = []; hist = []; time = 0; rest = 0;
      for (var i = 0; i < N; i++) {
        var a = rnd(0, 6.283);
        P.push({ x: rnd(0.03, 0.97), y: rnd(0.04, 0.96), vx: Math.cos(a) * rnd(0.03, 0.08), vy: Math.sin(a) * rnd(0.03, 0.08), s: 0, age: 0 });
      }
      P[0].s = 1; P[0].x = 0.12; P[0].y = 0.5;
    }
    reset();
    return {
      step: function (dt) {
        time += dt;
        var I = 0, R = 0;
        P.forEach(function (p) {
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x < 0.02 || p.x > 0.98) p.vx *= -1;
          if (p.y < 0.03 || p.y > 0.97) p.vy *= -1;
          if (p.s === 1) { p.age += dt; if (p.age > recoverAfter) p.s = 2; }
        });
        P.forEach(function (p) {
          if (p.s !== 1) return;
          P.forEach(function (q) {
            if (q.s !== 0) return;
            var dx = q.x - p.x, dy = (q.y - p.y) * 0.62;
            if (dx * dx + dy * dy < radius * radius && Math.random() < beta * dt) { q.s = 1; q.age = 0; }
          });
        });
        P.forEach(function (p) { if (p.s === 1) I++; else if (p.s === 2) R++; });
        if (hist.length === 0 || time - hist[hist.length - 1][0] > 0.12) hist.push([time, (N - I - R) / N, I / N, R / N]);
        if (I === 0) { rest += dt; if (rest > 2.5) reset(); }
      },
      draw: function (c, w, h) {
        var top = h * 0.72, pad = 10;
        P.forEach(function (p) {
          var x = pad + p.x * (w - 2 * pad), y = 6 + p.y * (top - 14);
          if (p.s === 1) {
            c.beginPath(); c.arc(x, y, 7, 0, 6.283); c.fillStyle = rgba(C.silt, 0.18); c.fill();
            c.save(); c.shadowColor = C.sand; c.shadowBlur = 8;
            c.beginPath(); c.arc(x, y, 3.4, 0, 6.283); c.fillStyle = C.sand; c.fill(); c.restore();
          } else {
            c.beginPath(); c.arc(x, y, 2.6, 0, 6.283);
            c.fillStyle = p.s === 0 ? C.tealLight : rgba(C.teal, 0.45); c.fill();
          }
        });
        // live S, I, R curves along the bottom
        var y0 = h - 6, hh = h - top - 12, T = Math.max(22, time);
        c.strokeStyle = rgba(C.foam, 0.12); c.lineWidth = 1;
        c.beginPath(); c.moveTo(pad, top + 4); c.lineTo(w - pad, top + 4); c.stroke();
        [[1, C.tealLight, 1.5], [3, rgba(C.teal, 0.8), 1.5], [2, C.sand, 2.4]].forEach(function (spec) {
          if (hist.length < 2) return;
          c.beginPath();
          hist.forEach(function (r, i) {
            var x = pad + (w - 2 * pad) * r[0] / T, y = y0 - hh * r[spec[0]];
            if (i) c.lineTo(x, y); else c.moveTo(x, y);
          });
          c.strokeStyle = spec[1]; c.lineWidth = spec[2]; c.stroke();
        });
      }
    };
  }

  /* ---------- 4. Precessing orbits around a compact star ---------- */
  function astro() {
    // Newtonian gravity plus the general-relativistic 1/r^4 term (Schwarzschild), in units where GM = 1.
    var eps = 0.035, O = [], time = 0;
    function make(r0, ecc, phase, col) {
      var vt = Math.sqrt((1 + ecc) / r0);
      return { x: r0 * Math.cos(phase), y: r0 * Math.sin(phase), vx: -vt * Math.sin(phase), vy: vt * Math.cos(phase), col: col, pts: [] };
    }
    function reset() {
      O = [make(0.95, 0.6, 0.2, C.sand), make(1.35, 0.42, 2.4, C.tealLight), make(1.1, 0.5, 4.3, C.foam)];
      time = 0;
    }
    reset();
    function acc(o) {
      var r2 = o.x * o.x + o.y * o.y, r = Math.sqrt(r2), L = o.x * o.vy - o.y * o.vx;
      var f = -(1 / r2) * (1 + 3 * eps * L * L / r2) / r;
      return [f * o.x, f * o.y];
    }
    return {
      step: function (dt) {
        time += dt;
        var sub = 24, hstep = dt * 0.9 / sub;
        O.forEach(function (o) {
          for (var s = 0; s < sub; s++) {               // velocity Verlet
            var a = acc(o);
            o.vx += 0.5 * hstep * a[0]; o.vy += 0.5 * hstep * a[1];
            o.x += hstep * o.vx; o.y += hstep * o.vy;
            a = acc(o);
            o.vx += 0.5 * hstep * a[0]; o.vy += 0.5 * hstep * a[1];
          }
          o.pts.push([o.x, o.y]); if (o.pts.length > 900) o.pts.shift();
        });
        if (time > 70) reset();
      },
      draw: function (c, w, h) {
        var cx = w / 2, cy = h / 2, S = Math.min(w / 6.4, h / 4.6);
        O.forEach(function (o) {
          var n = o.pts.length;
          for (var i = 1; i < n; i++) {
            c.beginPath();
            c.moveTo(cx + S * o.pts[i - 1][0], cy - S * o.pts[i - 1][1]); c.lineTo(cx + S * o.pts[i][0], cy - S * o.pts[i][1]);
            c.strokeStyle = rgba(o.col, 0.05 + 0.75 * Math.pow(i / n, 2)); c.lineWidth = 1.3; c.stroke();
          }
        });
        var g = c.createRadialGradient(cx, cy, 0, cx, cy, S * 0.55);
        g.addColorStop(0, rgba(C.foam, 1)); g.addColorStop(0.28, rgba(C.sand, 0.95)); g.addColorStop(0.5, rgba(C.silt, 0.5)); g.addColorStop(1, rgba(C.silt, 0));
        c.fillStyle = g; c.beginPath(); c.arc(cx, cy, S * 0.55, 0, 6.283); c.fill();
        O.forEach(function (o) {
          c.save(); c.shadowColor = o.col; c.shadowBlur = 8;
          c.beginPath(); c.arc(cx + S * o.x, cy - S * o.y, 3.2, 0, 6.283); c.fillStyle = C.foam; c.fill(); c.restore();
        });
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
