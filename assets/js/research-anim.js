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

  /* ---------- 2. Cnoidal (Jacobi elliptic) periodic waves as the modulus m changes ---------- */
  function sncndn(uu, emc) {                        // Jacobi sn, cn, dn with parameter m = 1 - emc
    var CA = 0.0003, a, b, c, d = 1, u = uu, em = [], en = [], sn, cn, dn = 1, l = 0, i, ii;
    if (emc > 1e-12) {
      a = 1;
      for (i = 0; i < 13; i++) {
        l = i; em[i] = a; en[i] = (emc = Math.sqrt(emc)); c = 0.5 * (a + emc);
        if (Math.abs(a - emc) <= CA * a) break;
        emc *= a; a = c;
      }
      u *= c; sn = Math.sin(u); cn = Math.cos(u);
      if (sn) {
        a = cn / sn; c *= a;
        for (ii = l; ii >= 0; ii--) { b = em[ii]; a *= c; c *= dn; dn = (en[ii] + a) / (b + a); a = c / b; }
        a = 1 / Math.sqrt(c * c + 1); sn = sn >= 0 ? a : -a; cn = c * sn;
      }
    } else { cn = 1 / Math.cosh(u); dn = cn; sn = Math.tanh(u); }
    return [sn, cn, dn];
  }
  function ellK(m) {                                // complete elliptic integral K(m) by the AGM
    var a = 1, b = Math.sqrt(Math.max(1e-16, 1 - m));
    for (var i = 0; i < 30 && Math.abs(a - b) > 1e-12; i++) { var t = (a + b) / 2; b = Math.sqrt(a * b); a = t; }
    return Math.PI / (2 * a);
  }
  function evolution() {
    var t = 0, phase = 0, hist = [], acc = 0, Tcycle = 14, nW = 3;
    function mOf(tt) {
      var q = 0.5 - 0.5 * Math.cos(2 * Math.PI * tt / Tcycle);   // 0 -> 1 -> 0
      return q < 0.8 ? 0.95 * q / 0.8 : 1 - 0.05 * Math.pow(10, -5 * (q - 0.8) / 0.2);
    }
    function profile(m, ph, n) {
      var K = ellK(m), out = new Float64Array(n + 1);
      for (var i = 0; i <= n; i++) {
        var xi = 2 * K * (nW * i / n - ph), cn = sncndn(xi, 1 - m)[1];
        out[i] = cn * cn;
      }
      return out;
    }
    return {
      step: function (dt) {
        t += dt; phase += dt * 0.32; acc += dt;
        if (acc > 0.32) { acc = 0; hist.push([mOf(t), phase]); if (hist.length > 11) hist.shift(); }
      },
      draw: function (c, w, h) {
        var f = fs(w), n = Math.min(300, Math.round(w / 1.4)), base = h * 0.9, amp = h * 0.44, m = mOf(t);
        // earlier values of m, stacked behind
        for (var j = 0; j < hist.length; j++) {
          var off = (hist.length - j) * h * 0.028, pr = profile(hist[j][0], hist[j][1], n);
          c.beginPath();
          for (var i = 0; i <= n; i++) { var x = w * i / n, y = base - off - amp * 0.92 * pr[i]; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
          c.strokeStyle = rgba(C.tealLight, 0.05 + 0.03 * j); c.lineWidth = 1.1; c.stroke();
        }
        var pr0 = profile(m, phase, n);
        c.beginPath();
        for (i = 0; i <= n; i++) { x = w * i / n; y = base - amp * pr0[i]; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
        c.lineTo(w, h); c.lineTo(0, h); c.closePath();
        var g = c.createLinearGradient(0, base - amp, 0, h);
        g.addColorStop(0, rgba(C.silt, 0.55)); g.addColorStop(0.6, rgba(C.mid, 0.3)); g.addColorStop(1, rgba(C.deep, 0.1));
        c.fillStyle = g; c.fill();
        c.beginPath();
        for (i = 0; i <= n; i++) { x = w * i / n; y = base - amp * pr0[i]; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
        c.save(); c.shadowColor = rgba(C.sand, 0.85); c.shadowBlur = 10; c.strokeStyle = C.foam; c.lineWidth = 2.3; c.stroke(); c.restore();
        // the modulus gauge
        var gx0 = 14, gx1 = Math.min(w - 14, w * 0.62), gy = f + 22, pos = gx0 + (gx1 - gx0) * m;
        label(c, "Jacobi elliptic wave  u = cn²(ξ | m)", 14, f + 6, f, C.sand, "left", 600);
        c.strokeStyle = rgba(C.foam, 0.25); c.lineWidth = 3; c.lineCap = "round";
        c.beginPath(); c.moveTo(gx0, gy); c.lineTo(gx1, gy); c.stroke();
        c.strokeStyle = C.silt; c.beginPath(); c.moveTo(gx0, gy); c.lineTo(pos, gy); c.stroke(); c.lineCap = "butt";
        c.beginPath(); c.arc(pos, gy, 5, 0, 6.283); c.fillStyle = C.foam; c.fill();
        label(c, "m = " + (m > 0.9999 ? m.toFixed(6) : m.toFixed(3)), gx1 + 10, gy + f * 0.35, f * 0.95, C.foam, "left", 600);
        label(c, "m → 0: cosine wave", gx0, gy + f + 6, f * 0.8, rgba(C.foam, 0.6));
        label(c, "m → 1: solitary waves", gx1, gy + f + 6, f * 0.8, rgba(C.foam, 0.6), "right");
      }
    };
  }

  /* ---------- 3. SEIR epidemic: people moving between compartments, with live curves ---------- */
  function biology() {
    // S -> E at rate beta*S*I/N, E -> I at rate sigma, I -> R at rate gamma (days). R0 = beta/gamma = 3.
    var N = 120, beta = 0.6, sigma = 1 / 3, gamma = 1 / 5, P = [], day = 0, hist = [], hold = 0, dayLen = 0.11;
    var COL = [C.tealLight, "#d9a441", C.sand, rgba(C.foam, 0.5)], NAMES = ["Susceptible", "Exposed", "Infectious", "Recovered"];
    function reset() {
      P = []; for (var i = 0; i < N; i++) P.push({ s: 0, from: 0, k: 1, slot: i });
      P[0].s = 2; P[1].s = 2; day = 0; hist = []; hold = 0;
    }
    reset();
    function counts() { var n = [0, 0, 0, 0]; P.forEach(function (p) { n[p.s]++; }); return n; }
    return {
      step: function (dt) {
        P.forEach(function (p) { if (p.k < 1) p.k = Math.min(1, p.k + dt * 1.6); });
        var n = counts();
        if (n[1] + n[2] === 0) { hold += dt; if (hold > 3) reset(); return; }
        var dd = dt / dayLen; day += dd;
        P.forEach(function (p) {
          var r = p.s === 0 ? beta * n[2] / N : p.s === 1 ? sigma : p.s === 2 ? gamma : 0;
          if (r && Math.random() < 1 - Math.exp(-r * dd)) { p.from = p.s; p.s++; p.k = 0; }
        });
        if (!hist.length || day - hist[hist.length - 1][0] > 0.5) { var m = counts(); hist.push([day, m[0] / N, m[1] / N, m[2] / N, m[3] / N]); }
      },
      draw: function (c, w, h) {
        var f = fs(w), top = f + 18, boxH = h * 0.42, gap = w * 0.035, bw = (w - 28 - 3 * gap) / 4, by = top + 6;
        label(c, "SEIR epidemic model", 14, f + 6, f, C.sand, "left", 600);
        label(c, "day " + Math.floor(day), w - 14, f + 6, f * 0.9, rgba(C.foam, 0.65), "right");
        var boxes = [];
        for (var k = 0; k < 4; k++) {
          var x0 = 14 + k * (bw + gap); boxes.push(x0);
          c.strokeStyle = rgba(COL[k] === COL[3] ? C.foam : COL[k], 0.45); c.lineWidth = 1.2;
          c.beginPath(); c.roundRect ? c.roundRect(x0, by, bw, boxH, 8) : c.rect(x0, by, bw, boxH); c.stroke();
          label(c, NAMES[k], x0 + bw / 2, by + boxH + f + 2, f * 0.82, k === 3 ? rgba(C.foam, 0.7) : COL[k], "center", 600);
          if (k < 3) {
            var ax = x0 + bw + 3, ay = by + boxH / 2;
            c.strokeStyle = rgba(C.foam, 0.4); c.lineWidth = 1.4;
            c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + gap - 6, ay); c.lineTo(ax + gap - 11, ay - 4); c.moveTo(ax + gap - 6, ay); c.lineTo(ax + gap - 11, ay + 4); c.stroke();
            label(c, ["β", "σ", "γ"][k], ax + (gap - 6) / 2, ay - 6, f * 0.85, rgba(C.foam, 0.75), "center", 600);
          }
        }
        // people: each sits in a grid inside its compartment and glides along when it moves on
        var cols = Math.max(4, Math.floor(bw / 11)), cell = bw / cols, idx = [0, 0, 0, 0];
        var r0 = Math.max(2, Math.min(3.3, cell * 0.3));
        P.forEach(function (p) {
          var i = idx[p.s]++, cx = boxes[p.s] + (i % cols + 0.5) * cell, cy = by + boxH - (Math.floor(i / cols) + 0.5) * cell;
          if (cy < by + 3) cy = by + 3 + (i % 3);
          if (p.k < 1) {
            var fx = boxes[p.from] + bw * 0.8, fy = by + boxH * 0.5, e = p.k * p.k * (3 - 2 * p.k);
            cx = fx + (cx - fx) * e; cy = fy + (cy - fy) * e - Math.sin(Math.PI * e) * boxH * 0.25;
          }
          c.beginPath(); c.arc(cx, cy, r0, 0, 6.283);
          if (p.s === 2) { c.save(); c.shadowColor = C.sand; c.shadowBlur = 7; c.fillStyle = COL[2]; c.fill(); c.restore(); }
          else { c.fillStyle = COL[p.s]; c.fill(); }
        });
        // live curves
        var cy0 = by + boxH + f + 14, cy1 = h - 8, cx0 = 14, cx1 = w - 14, D = Math.max(90, day);
        c.strokeStyle = rgba(C.foam, 0.15); c.lineWidth = 1; c.beginPath(); c.moveTo(cx0, cy1); c.lineTo(cx1, cy1); c.stroke();
        for (k = 0; k < 4; k++) {
          if (hist.length < 2) break;
          c.beginPath();
          hist.forEach(function (r, i) { var x = cx0 + (cx1 - cx0) * r[0] / D, y = cy1 - (cy1 - cy0) * r[k + 1]; if (i) c.lineTo(x, y); else c.moveTo(x, y); });
          c.strokeStyle = COL[k]; c.lineWidth = k === 2 ? 2.4 : 1.6; c.stroke();
        }
      }
    };
  }

  /* ---------- 4. Tidal deformation of two compact stars spiralling together ---------- */
  function astro() {
    // Two compact stars (drawn as cut-aways: core and shell, as in gravastar-like models) inspiral.
    // Each is stretched towards its companion by the tidal field; the stretch grows as (R/d)^3,
    // set by the tidal Love number. Gravitational waves leave as a two-armed spiral, and the
    // chirp (rising frequency and amplitude) is drawn along the bottom.
    var t = 0, tc = 11, d0 = 1, hist = [], buf = null, img = null, gw = 0, gh = 0, flash = 0;
    function sep(tt) { return d0 * Math.pow(Math.max(1e-4, 1 - tt / tc), 0.25); }
    var phase = 0, ph = [];
    return {
      step: function (dt) {
        if (t >= tc - 0.02) { flash += dt; if (flash > 2.2) { t = 0; phase = 0; ph = []; hist = []; flash = 0; } return; }
        t += dt; var d = sep(t), om = 2.2 * Math.pow(d0 / d, 1.5);
        phase += om * dt; ph.push([t, phase, d]); if (ph.length > 900) ph.shift();
        hist.push([t, Math.pow(d0 / d, 1.0) * Math.cos(2 * phase)]); if (hist.length > 700) hist.shift();
      },
      draw: function (c, w, h) {
        var f = fs(w), cx = w / 2, cy = h * 0.46, S = Math.min(w, h) * 0.3, d = sep(t);
        // gravitational-wave field: h ~ cos(2(theta - phase(t - r/c))), stored phase history
        var W = Math.max(80, Math.round(w / 3)), H = Math.max(50, Math.round(h / 3));
        if (W !== gw || H !== gh) { gw = W; gh = H; buf = document.createElement("canvas"); buf.width = W; buf.height = H; img = buf.getContext("2d").createImageData(W, H); }
        var dd = img.data, csp = 0.9, lastI = ph.length - 1;
        for (var py = 0; py < H; py++) for (var px = 0; px < W; px++) {
          var X = (px / W * w - cx) / S, Y = (py / H * h - cy) / S, r = Math.hypot(X, Y), o = 4 * (py * W + px);
          var tr = t - r / csp, val = 0;
          if (ph.length && tr > ph[0][0]) {
            var lo = 0, hi = lastI;
            while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (ph[mid][0] < tr) lo = mid; else hi = mid; }
            var P = ph[lo], A = Math.pow(d0 / P[2], 1.0) / (0.6 + r) * Math.min(1, r / 0.45);
            val = A * Math.cos(2 * (Math.atan2(Y, X) - P[1]));
          }
          var k = 0.5 + 0.5 * Math.max(-1, Math.min(1, val * 0.9));
          dd[o] = 0x16 + (0x4f - 0x16) * k * 0.9; dd[o + 1] = 0x29 + (0x8f - 0x29) * k * 0.9; dd[o + 2] = 0x2b + (0x86 - 0x2b) * k * 0.9; dd[o + 3] = 255;
        }
        buf.getContext("2d").putImageData(img, 0, 0);
        c.imageSmoothingEnabled = true; c.drawImage(buf, 0, 0, w, h);
        // the two stars
        var a = phase, R = S * 0.19, eps = Math.min(0.5, 0.09 * Math.pow(d0 / d, 2.4));
        [0, Math.PI].forEach(function (off, i) {
          var sx = cx + Math.cos(a + off) * d * S * 0.62, sy = cy + Math.sin(a + off) * d * S * 0.62 * 0.92;
          c.save(); c.translate(sx, sy); c.rotate(a + off);
          var g = c.createRadialGradient(0, 0, 0, 0, 0, R * 1.9);
          g.addColorStop(0, rgba(C.sand, 0.35)); g.addColorStop(1, rgba(C.sand, 0));
          c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, R * 1.9 * (1 + eps), R * 1.9 * (1 - eps / 2), 0, 0, 6.283); c.fill();
          c.beginPath(); c.ellipse(0, 0, R * (1 + eps), R * (1 - eps / 2), 0, 0, 6.283);
          c.fillStyle = i ? "#2f6463" : "#34706b"; c.fill();
          c.beginPath(); c.ellipse(0, 0, R * 0.62 * (1 + eps), R * 0.62 * (1 - eps / 2), 0, 0, 6.283);
          var cg = c.createRadialGradient(0, 0, 0, 0, 0, R * 0.62); cg.addColorStop(0, "#fff6e3"); cg.addColorStop(1, "#b08d57");
          c.fillStyle = cg; c.fill();                                           // de Sitter-like core
          c.lineWidth = 1.6; c.strokeStyle = C.foam;                           // thin shell
          c.beginPath(); c.ellipse(0, 0, R * 0.8 * (1 + eps), R * 0.8 * (1 - eps / 2), 0, 0, 6.283); c.stroke();
          c.restore();
        });
        if (flash > 0) {
          var fl = c.createRadialGradient(cx, cy, 0, cx, cy, S * (0.3 + flash));
          fl.addColorStop(0, rgba(C.foam, Math.max(0, 1 - flash / 2.2))); fl.addColorStop(1, rgba(C.sand, 0));
          c.fillStyle = fl; c.fillRect(0, 0, w, h);
        }
        // chirp
        var y0 = h - 22, amp = 14;
        c.strokeStyle = rgba(C.foam, 0.12); c.lineWidth = 1; c.beginPath(); c.moveTo(14, y0); c.lineTo(w - 14, y0); c.stroke();
        if (hist.length > 1) {
          c.beginPath();
          hist.forEach(function (q, i) { var x = 14 + (w - 28) * q[0] / tc, y = y0 - amp * 0.35 * q[1]; if (i) c.lineTo(x, y); else c.moveTo(x, y); });
          c.strokeStyle = C.sand; c.lineWidth = 1.4; c.stroke();
        }
        label(c, "Two compact stars, stretched by each other's tides", 14, f + 6, f, C.sand, "left", 600);
        label(c, "core and shell shown; the stretch is set by the tidal Love number", 14, 2 * f + 12, f * 0.85, rgba(C.foam, 0.7));
        label(c, "gravitational-wave chirp", w - 14, y0 - amp - 4, f * 0.8, rgba(C.sand, 0.85), "right");
      }
    };
  }

  /* ---------- 5. A neural-network controller balancing an inverted pendulum ---------- */
  function control() {
    var M = 1.0, m = 0.15, l = 0.6, g = 9.81;
    var K = [-3.873, -6.154, -52.91, -14.715];                    // optimal gains, learned by the network
    var Pm = [[4.767, 3.287, 11.398, 3.273], [3.287, 4.061, 14.839, 4.27], [11.398, 14.839, 80.625, 20.654], [3.273, 4.27, 20.654, 5.859]];
    var s = [0, 0, 0.25, 0], F = 0, t = 0, nextPush = 2.4, push = 0, pushDir = 1, V = [], tip = [];
    var W1 = [], W2 = [];
    for (var i = 0; i < 6; i++) { W1.push([rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]); W2.push(rnd(-1, 1)); }
    function deriv(st, Fc) {
      var th = st[2], thd = st[3], tmp = (Fc + m * l * thd * thd * Math.sin(th)) / (M + m);
      var thdd = (g * Math.sin(th) - Math.cos(th) * tmp) / (l * (4 / 3 - m * Math.cos(th) * Math.cos(th) / (M + m)));
      return [st[1], tmp - m * l * thdd * Math.cos(th) / (M + m), thd, thdd];
    }
    function lyap(st) { var v = 0; for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) v += st[i] * Pm[i][j] * st[j]; return v; }
    return {
      step: function (dt) {
        var sub = 8, hs = dt / sub;
        t += dt;
        if (t > nextPush) { pushDir = Math.random() < 0.5 ? -1 : 1; s[3] += pushDir * rnd(1.6, 2.4); push = 0.6; nextPush = t + rnd(2.6, 3.6); }
        push = Math.max(0, push - dt);
        for (var q = 0; q < sub; q++) {
          F = 0; for (var i = 0; i < 4; i++) F -= K[i] * s[i];
          F = Math.max(-30, Math.min(30, F));
          var d = deriv(s, F); for (i = 0; i < 4; i++) s[i] += hs * d[i];
        }
        if (Math.abs(s[0]) > 2.2) s[0] *= 0.98;
        V.push(lyap(s)); if (V.length > 260) V.shift();
      },
      draw: function (c, w, h) {
        var f = fs(w), track = h * 0.7, S = Math.min(w / 6.5, h / 2.4), cx = w * 0.34 + s[0] * S * 0.55;
        // rail
        c.strokeStyle = rgba(C.foam, 0.3); c.lineWidth = 2; c.beginPath(); c.moveTo(14, track + 12); c.lineTo(w * 0.68, track + 12); c.stroke();
        // pole tip trail
        var px = cx + Math.sin(s[2]) * l * S * 1.6, py = track - Math.cos(s[2]) * l * S * 1.6;
        tip.push([px, py]); if (tip.length > 40) tip.shift();
        for (var i = 1; i < tip.length; i++) {
          c.beginPath(); c.moveTo(tip[i - 1][0], tip[i - 1][1]); c.lineTo(tip[i][0], tip[i][1]);
          c.strokeStyle = rgba(C.sand, 0.5 * i / tip.length); c.lineWidth = 2; c.stroke();
        }
        // cart and pole
        c.fillStyle = C.silt; c.beginPath(); c.roundRect ? c.roundRect(cx - 26, track - 6, 52, 22, 5) : c.rect(cx - 26, track - 6, 52, 22); c.fill();
        c.fillStyle = C.deep; [-15, 15].forEach(function (dx) { c.beginPath(); c.arc(cx + dx, track + 16, 4.5, 0, 6.283); c.fill(); });
        c.strokeStyle = C.foam; c.lineWidth = 3.2; c.lineCap = "round"; c.beginPath(); c.moveTo(cx, track); c.lineTo(px, py); c.stroke(); c.lineCap = "butt";
        c.save(); c.shadowColor = C.sand; c.shadowBlur = 10; c.beginPath(); c.arc(px, py, 6.5, 0, 6.283); c.fillStyle = C.sand; c.fill(); c.restore();
        // control force arrow
        var fa = F / 30 * 40;
        if (Math.abs(fa) > 2) {
          c.strokeStyle = C.tealLight; c.lineWidth = 2.2; c.beginPath(); c.moveTo(cx, track + 30); c.lineTo(cx + fa, track + 30);
          c.lineTo(cx + fa - Math.sign(fa) * 6, track + 26); c.moveTo(cx + fa, track + 30); c.lineTo(cx + fa - Math.sign(fa) * 6, track + 34); c.stroke();
        }
        if (push > 0) {
          var hx = px - pushDir * 34, hy = py;
          c.strokeStyle = rgba("#e07a5f", Math.min(1, push * 2)); c.lineWidth = 2.5;
          c.beginPath(); c.moveTo(hx, hy); c.lineTo(px - pushDir * 10, hy); c.stroke();
          label(c, "push", hx, hy - 8, f * 0.8, rgba("#e07a5f", Math.min(1, push * 2)), "center", 600);
        }
        // neural network (right): inputs = state, hidden layer, output = force
        var nx0 = w * 0.74, nx1 = w * 0.86, nx2 = w * 0.96, ny0 = f + 30, ny1 = h * 0.62;
        var inp = [s[0] / 2, s[1] / 3, s[2] * 3, s[3] / 2], hid = W1.map(function (row) { var z = 0; for (var k = 0; k < 4; k++) z += row[k] * inp[k]; return Math.tanh(z); });
        function ys(n, k) { return ny0 + (ny1 - ny0) * (k + 0.5) / n; }
        for (var a = 0; a < 4; a++) for (var b = 0; b < 6; b++) {
          var st = Math.min(1, Math.abs(W1[b][a] * inp[a]));
          c.strokeStyle = rgba(C.tealLight, 0.08 + 0.6 * st); c.lineWidth = 1; c.beginPath(); c.moveTo(nx0, ys(4, a)); c.lineTo(nx1, ys(6, b)); c.stroke();
        }
        for (b = 0; b < 6; b++) { c.strokeStyle = rgba(C.sand, 0.1 + 0.6 * Math.abs(hid[b])); c.beginPath(); c.moveTo(nx1, ys(6, b)); c.lineTo(nx2, ys(1, 0)); c.stroke(); }
        inp.forEach(function (v, k) { c.beginPath(); c.arc(nx0, ys(4, k), 4.5, 0, 6.283); c.fillStyle = rgba(C.tealLight, 0.3 + 0.7 * Math.min(1, Math.abs(v))); c.fill(); });
        hid.forEach(function (v, k) { c.beginPath(); c.arc(nx1, ys(6, k), 4.5, 0, 6.283); c.fillStyle = rgba(C.sand, 0.25 + 0.75 * Math.abs(v)); c.fill(); });
        c.beginPath(); c.arc(nx2, ys(1, 0), 6, 0, 6.283); c.fillStyle = C.silt; c.fill();
        label(c, "neural-network controller", (nx0 + nx2) / 2, ny0 - 10, f * 0.8, rgba(C.foam, 0.7), "center", 600);
        label(c, "state → force", (nx0 + nx2) / 2, ny1 + f * 0.9, f * 0.75, rgba(C.foam, 0.5), "center");
        // Lyapunov function V(t)
        var vx0 = w * 0.72, vx1 = w - 12, vy0 = h * 0.74, vy1 = h - 10, vmax = 30;
        c.strokeStyle = rgba(C.foam, 0.2); c.lineWidth = 1; c.beginPath(); c.moveTo(vx0, vy0); c.lineTo(vx0, vy1); c.lineTo(vx1, vy1); c.stroke();
        c.beginPath();
        V.forEach(function (v, k) { var x = vx0 + (vx1 - vx0) * k / 259, y = vy1 - (vy1 - vy0) * Math.min(1, v / vmax); if (k) c.lineTo(x, y); else c.moveTo(x, y); });
        c.strokeStyle = C.sand; c.lineWidth = 1.6; c.stroke();
        label(c, "Lyapunov V(t)", vx0 + 4, vy0 + f * 0.6, f * 0.75, rgba(C.foam, 0.6));
        label(c, "Balancing an inverted pendulum", 14, f + 6, f, C.sand, "left", 600);
        label(c, "a learned controller; V falls after every push", 14, 2 * f + 12, f * 0.85, rgba(C.foam, 0.7));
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
