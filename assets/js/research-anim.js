/*
 * Field animations for the MPB Lab website (homepage cards, Research page, area pages).
 * Each <canvas data-anim="..."> gets a small live simulation of its field's mathematics:
 *
 *   plasma-waves              two KdV solitons colliding and passing through each other (exact 2-soliton solution)
 *   evolution-equations       Burgers equation: a smooth wave steepening into a shock, drawn as a 3D space-time surface
 *   mathematical-biology      nerve impulses travelling along an axon (FitzHugh-Nagumo cable), drawn as a 3D surface
 *   relativistic-astrophysics an accretion disc around a compact star, with Doppler brightening and a lensed far side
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

  /* Shared: draw a history of profiles as a lit 3D surface (newest in front, hidden lines removed). */
  function surface(c, w, h, hist, opt) {
    var M = hist.length, depth = opt.depth || 0.42, n = hist[0] ? hist[0].length : 0;
    if (!n) return;
    var front = h * (opt.base || 0.9), amp = h * (opt.amp || 0.36), back = front - h * depth;
    for (var j = 0; j < M; j++) {                       // j = 0 is the oldest row (furthest back)
      var row = hist[j], d = 1 - j / Math.max(1, M - 1);  // d = 1 far, 0 near
      var sc = 1 - 0.28 * d, y0 = front - (front - back) * d, x0 = w * (0.5 - 0.5 * sc) + w * 0.06 * d;
      c.beginPath();
      for (var i = 0; i < n; i++) {
        var x = x0 + w * sc * i / (n - 1), y = y0 - amp * sc * opt.norm(row[i]);
        if (i) c.lineTo(x, y); else c.moveTo(x, y);
      }
      var near = j === M - 1;
      c.lineTo(x0 + w * sc, y0 + 2); c.lineTo(x0, y0 + 2); c.closePath();
      var g = c.createLinearGradient(0, y0 - amp * sc, 0, y0);
      g.addColorStop(0, opt.fillTop(1 - d)); g.addColorStop(1, rgba("#16292b", 1));
      c.fillStyle = g; c.fill();
      c.beginPath();
      for (i = 0; i < n; i++) {
        x = x0 + w * sc * i / (n - 1); y = y0 - amp * sc * opt.norm(row[i]);
        if (i) c.lineTo(x, y); else c.moveTo(x, y);
      }
      if (near) { c.save(); c.shadowColor = rgba(C.sand, 0.9); c.shadowBlur = 12; c.strokeStyle = C.foam; c.lineWidth = 2.6; c.stroke(); c.restore(); }
      else { c.strokeStyle = opt.line(1 - d); c.lineWidth = 1.1 + 0.6 * (1 - d); c.stroke(); }
    }
  }

  /* ---------- 2. Burgers equation: a smooth wave steepening into a shock ---------- */
  function evolution() {
    var N = 200, L = 2 * Math.PI, dx = L / N, nu = 0.008, u = new Float64Array(N), un = new Float64Array(N);
    var hist = [], M = 34, time = 0, acc = 0;
    function reset() { for (var i = 0; i < N; i++) u[i] = 0.25 + Math.sin(i * dx); hist = []; time = 0; acc = 0; }
    function flux(a, b) {
      var fa = a * a / 2, fb = b * b / 2;
      if (a <= b) { if (a > 0) return fa; if (b < 0) return fb; return 0; }
      return Math.max(fa, fb);
    }
    function sub(dt) {
      for (var i = 0; i < N; i++) {
        var im = (i - 1 + N) % N, ip = (i + 1) % N;
        un[i] = u[i] - dt / dx * (flux(u[i], u[ip]) - flux(u[im], u[i])) + nu * dt / (dx * dx) * (u[ip] - 2 * u[i] + u[im]);
      }
      var tmp = u; u = un; un = tmp;
    }
    function snap() { var row = new Float64Array(N + 1); for (var i = 0; i <= N; i++) row[i] = u[i % N]; hist.push(row); if (hist.length > M) hist.shift(); }
    reset();
    for (var k = 0; k < M; k++) snap();
    return {
      step: function (dt) {
        var t = dt * 0.9, steps = Math.max(1, Math.ceil(t / 0.006));
        for (var q = 0; q < steps; q++) sub(t / steps);
        time += t; acc += t;
        if (acc > 0.07) { snap(); acc = 0; }
        if (time > 6.5) { reset(); for (var k = 0; k < M; k++) snap(); }
      },
      draw: function (c, w, h) {
        surface(c, w, h, hist, {
          base: 0.92, amp: 0.2, depth: 0.5,
          norm: function (v) { return v + 0.75; },
          fillTop: function (q) { return rgba(C.mid, 0.25 + 0.55 * q); },
          line: function (q) { return rgba(q > 0.6 ? C.sand : C.tealLight, 0.18 + 0.55 * q); }
        });
      }
    };
  }

  /* ---------- 3. Nerve impulses travelling along an axon (FitzHugh-Nagumo cable) ---------- */
  function biology() {
    var N = 180, D = 1.0, dx = 0.6, a = 0.7, b = 0.8, eps = 0.08;
    var v = new Float64Array(N), wv = new Float64Array(N), lap = new Float64Array(N), hist = [], M = 34, time = 0, acc = 0, nextStim = 0.2;
    function rest() { for (var i = 0; i < N; i++) { v[i] = -1.199; wv[i] = -0.624; } }
    rest();
    function sub(dt, stim) {
      for (var i = 0; i < N; i++) {
        var l = i ? v[i - 1] : v[1], r = i < N - 1 ? v[i + 1] : v[N - 2];
        lap[i] = (l - 2 * v[i] + r) / (dx * dx);
      }
      for (i = 0; i < N; i++) {
        var I = (stim && i < 6) ? 1.6 : 0;
        var vv = v[i];
        v[i] = vv + dt * (D * lap[i] + vv - vv * vv * vv / 3 - wv[i] + I);
        wv[i] = wv[i] + dt * eps * (vv + a - b * wv[i]);
      }
    }
    function snap() { hist.push(Float64Array.from(v)); if (hist.length > M) hist.shift(); }
    for (var k = 0; k < M; k++) snap();
    return {
      step: function (dt) {
        var t = dt * 14, steps = Math.max(1, Math.ceil(t / 0.04));
        for (var q = 0; q < steps; q++) {
          time += t / steps;
          var stim = time > nextStim && time < nextStim + 1.6;
          if (time > nextStim + 1.6) nextStim += 26;
          sub(t / steps, stim);
        }
        acc += t;
        if (acc > 1.1) { snap(); acc = 0; }
      },
      draw: function (c, w, h) {
        surface(c, w, h, hist, {
          base: 0.84, amp: 0.13, depth: 0.42,
          norm: function (x) { return x + 2.0; },
          fillTop: function (q) { return rgba(C.silt, 0.15 + 0.45 * q); },
          line: function (q) { return rgba(q > 0.6 ? C.sand : C.tealLight, 0.16 + 0.55 * q); }
        });
      }
    };
  }

  /* ---------- 4. Accretion disc around a compact star ---------- */
  function astro() {
    // Rendered pixel by pixel. The disc is a thin ring of gas seen almost edge-on; gas orbits at
    // the Keplerian rate (omega ~ r^-1.5), so inner rings swirl faster. Hotter gas near the star is
    // brighter, the side moving towards us is brightened by Doppler beaming, and light from the far
    // side of the disc is bent over the top of the star (and faintly under it), as in images of black holes.
    var rin = 1.5, rout = 4.6, inc = 0.2, t = 0, map = null, buf = null, img = null, gw = 0, gh = 0;
    var NR = 64, NA = 256, noise = new Float32Array(NR * NA);
    (function () {                                  // smooth random streaks along each ring
      var k, base = [];
      for (k = 0; k < NR * NA; k++) base.push(Math.random());
      for (var r = 0; r < NR; r++) for (var a = 0; a < NA; a++) {
        var acc = 0, wsum = 0;
        for (var da = -6; da <= 6; da++) for (var dr = -1; dr <= 1; dr++) {
          var rr = Math.min(NR - 1, Math.max(0, r + dr)), aa = (a + da + NA) % NA, wt = Math.exp(-(da * da) / 18 - dr * dr);
          acc += base[rr * NA + aa] * wt; wsum += wt;
        }
        noise[r * NA + a] = acc / wsum;
      }
    })();
    function build(W, H) {
      gw = W; gh = H; map = new Float32Array(W * H * 3);   // r, phi, weight
      var S = Math.min(W / 11, H / 5.6), cx = W / 2, cy = H * 0.54, ph = 1.0;   // ph: photon-ring radius (units)
      for (var py = 0; py < H; py++) for (var px = 0; px < W; px++) {
        var X = (px - cx) / S, Y = (cy - py) / S, o = 3 * (py * W + px), rho = Math.hypot(X, Y);
        map[o + 2] = 0;
        // primary image: where the line of sight meets the tilted disc
        var zd = Y / Math.sin(inc), r = Math.hypot(X, zd), phi = Math.atan2(zd, X);
        var behind = zd > 0 && rho < ph;
        if (r > rin && r < rout && !behind) { map[o] = r; map[o + 1] = phi; map[o + 2] = 1; continue; }
        if (rho < ph * 0.97) { map[o + 2] = -1; continue; }           // the star's shadow
        // lensed image of the far side, wrapped around the star
        var th = Math.atan2(Y, X), rl = rin + (rho - ph * 1.02) / (ph * 1.05) * (rout - rin);
        if (rl > rin && rl < rout) {
          var wgt = Y > 0 ? 0.9 * Math.pow(Math.sin(th), 0.6) + 0.1 : 0.22 * Math.pow(-Math.sin(th), 2);
          map[o] = rl; map[o + 1] = Math.PI - th; map[o + 2] = 2 + Math.max(0, wgt);
        }
      }
      buf = document.createElement("canvas"); buf.width = W; buf.height = H;
      img = buf.getContext("2d").createImageData(W, H);
    }
    function colour(q) {                              // q = 0 hottest (inner) .. 1 coolest (outer)
      var st = [[0, 255, 252, 244], [0.25, 240, 222, 184], [0.55, 196, 150, 90], [0.8, 120, 104, 74], [1, 47, 100, 99]];
      for (var k = 1; k < st.length; k++) if (q <= st[k][0]) {
        var A = st[k - 1], B = st[k], f = (q - A[0]) / (B[0] - A[0]);
        return [A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f, A[3] + (B[3] - A[3]) * f];
      }
      return [47, 100, 99];
    }
    return {
      step: function (dt) { t += dt; },
      draw: function (c, w, h) {
        var W = Math.max(150, Math.round(w / 1.4)), H = Math.max(90, Math.round(h / 1.4));
        if (W !== gw || H !== gh) build(W, H);
        var d = img.data, bg = [0x16, 0x29, 0x2b];
        for (var i = 0, n = W * H; i < n; i++) {
          var o = 3 * i, k = map[o + 2], p = 4 * i, R = bg[0], G = bg[1], B = bg[2];
          if (k === -1) { R = 4; G = 8; B = 9; }
          else if (k === 9) { R = 250; G = 240; B = 220; }
          else if (k > 0) {
            var r = map[o], phi = map[o + 1], q = (r - rin) / (rout - rin);
            var ang = phi - 1.6 * t * Math.pow(r / rin, -1.5);
            var ai = ((Math.floor(ang / 6.2832 * NA) % NA) + NA) % NA, ri = Math.min(NR - 1, Math.floor(q * NR));
            var tex = 0.55 + 0.9 * (noise[ri * NA + ai] - 0.5) * 2.2;
            var dop = 1 + 0.55 * Math.cos(phi) * Math.pow(rin / r, 0.5);     // approaching side brighter
            var edge = Math.min(1, (r - rin) / 0.12) * Math.min(1, (rout - r) / 0.9);
            var I = Math.max(0, tex * dop * edge * (1.25 - 0.7 * q)) * (k >= 2 ? (k - 2) * 1.05 : 1);
            var col = colour(q);
            R = bg[0] + (col[0] - bg[0]) * Math.min(1, I); G = bg[1] + (col[1] - bg[1]) * Math.min(1, I); B = bg[2] + (col[2] - bg[2]) * Math.min(1, I);
            if (I > 1) { var e = Math.min(1, (I - 1) * 0.6); R += (255 - R) * e; G += (255 - G) * e; B += (255 - B) * e; }
          }
          d[p] = R; d[p + 1] = G; d[p + 2] = B; d[p + 3] = 255;
        }
        buf.getContext("2d").putImageData(img, 0, 0);
        c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
        c.save(); c.filter = "blur(0.6px)"; c.drawImage(buf, 0, 0, w, h); c.restore();
        // photon ring, drawn as a smooth arc over the top half (the near side of the disc covers the rest)
        var Sp = Math.min(W / 11, H / 5.6) * (w / W);
        c.save(); c.shadowColor = rgba(C.sand, 0.9); c.shadowBlur = 6;
        c.beginPath(); c.arc(w / 2, h * 0.54, Sp * 1.0, Math.PI + 0.12, 2 * Math.PI - 0.12);
        c.strokeStyle = rgba(C.foam, 0.95); c.lineWidth = 1.6; c.stroke(); c.restore();
        var g = c.createRadialGradient(w / 2, h * 0.54, 0, w / 2, h * 0.54, w * 0.45);
        g.addColorStop(0, rgba(C.silt, 0.0)); g.addColorStop(0.3, rgba(C.silt, 0.08)); g.addColorStop(1, rgba(C.silt, 0));
        c.fillStyle = g; c.fillRect(0, 0, w, h);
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
