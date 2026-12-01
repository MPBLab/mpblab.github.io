/*
 * Field animations for the MPB Lab website (homepage cards, Research page, area pages).
 * Each <canvas data-anim="..."> gets a small live simulation of its field's mathematics:
 *
 *   plasma-waves              two KdV solitons colliding and passing through each other (exact 2-soliton solution)
 *   evolution-equations       Burgers equation: a smooth wave steepening into a shock, drawn as a 3D space-time surface
 *   mathematical-biology      nerve impulses travelling along an axon (FitzHugh-Nagumo cable), drawn as a 3D surface
 *   relativistic-astrophysics an accretion disc around a compact star, with Doppler brightening and a lensed far side
 *   control-systems           a deep neural network: signals flowing from the inputs through hidden layers to the outputs
 *
 * Colours follow the site's "Bore" palette. Each animation rests on a still frame and plays
 * only while the mouse is over its card or a finger is held on it.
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
  function glow(c, color, width, haloColor) {      // cheap glow: a wide faint stroke under a thin bright one
    c.strokeStyle = haloColor; c.lineWidth = width * 3.2; c.stroke();
    c.strokeStyle = color; c.lineWidth = width; c.stroke();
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
        glow(c, C.foam, 2.2, rgba(C.sand, 0.22));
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
    // 3D surface plot of the travelling cnoidal wave u(x, t) = cn^2(2K(m)(x - ct) | m) over x and t,
    // while the modulus m slowly sweeps from 0 to 1 and back.
    var T = 0, Tcycle = 16, nx = 46, ny = 22, colCache = {};
    function mOf(tt) {
      var q = 0.5 - 0.5 * Math.cos(2 * Math.PI * tt / Tcycle);
      return q < 0.8 ? 0.95 * q / 0.8 : 1 - 0.05 * Math.pow(10, -5 * (q - 0.8) / 0.2);
    }
    var stops = [[0, [31, 61, 64]], [0.3, [47, 100, 99]], [0.55, [79, 143, 134]], [0.78, [176, 141, 87]], [0.92, [233, 217, 184]], [1, [246, 247, 242]]];
    function cmap(v, sh) {
      v = Math.max(0, Math.min(1, v));
      var key = Math.round(v * 48) * 16 + Math.round((sh - 0.5) * 20);
      if (colCache[key]) return colCache[key];
      return (colCache[key] = cmapRaw(Math.round(v * 48) / 48, 0.5 + Math.round((sh - 0.5) * 20) / 20));
    }
    function cmapRaw(v, sh) {
      for (var k = 1; k < stops.length; k++) if (v <= stops[k][0]) {
        var A = stops[k - 1], B = stops[k], f = (v - A[0]) / (B[0] - A[0]);
        return "rgb(" + Math.round((A[1][0] + (B[1][0] - A[1][0]) * f) * sh) + "," + Math.round((A[1][1] + (B[1][1] - A[1][1]) * f) * sh) + "," + Math.round((A[1][2] + (B[1][2] - A[1][2]) * f) * sh) + ")";
      }
      return "rgb(246,247,242)";
    }
    return {
      step: function (dt) { T += dt; },
      draw: function (c, w, h) {
        var f = fs(w), m = mOf(T), K = ellK(m), az = 0.5 + 0.12 * Math.sin(T * 0.25), el = 0.62;
        var ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(el), se = Math.sin(el);
        var sc = Math.min(w * 0.62, h * 1.05), ox = w * 0.5, oy = h * 0.66;
        function P(X, Y, Z) {                       // X, Y in [-0.5, 0.5] (x, t), Z height; camera above, looking down
          var xr = X * ca - Y * sa, yr = X * sa + Y * ca;
          return [ox + sc * xr, oy - sc * (Z * ce * 0.42 + yr * se * 0.75), yr];
        }
        var U = [], i, j;
        for (j = 0; j <= ny; j++) {
          var row = [];
          for (i = 0; i <= nx; i++) {
            var x = i / nx, tt = j / ny, xi = 2 * K * (2 * x - 0.9 * tt - 0.35 * T);
            var cn = sncndn(xi, 1 - m)[1]; row.push(cn * cn);
          }
          U.push(row);
        }
        // axes box (back edges)
        c.strokeStyle = rgba(C.foam, 0.22); c.lineWidth = 1;
        [[[-0.5, 0.5, 0], [0.5, 0.5, 0]], [[-0.5, 0.5, 0], [-0.5, -0.5, 0]], [[-0.5, 0.5, 0], [-0.5, 0.5, 0.9]], [[0.5, 0.5, 0], [0.5, 0.5, 0.9]], [[-0.5, -0.5, 0], [-0.5, -0.5, 0.9]]].forEach(function (e) {
          var a1 = P(e[0][0], e[0][1], e[0][2]), b1 = P(e[1][0], e[1][1], e[1][2]);
          c.beginPath(); c.moveTo(a1[0], a1[1]); c.lineTo(b1[0], b1[1]); c.stroke();
        });
        // surface, drawn back to front
        var rows = []; for (j = 0; j < ny; j++) rows.push(j);
        if (P(0, 0.5, 0)[2] > P(0, -0.5, 0)[2]) rows.reverse();            // far rows first
        var cols = []; for (i = 0; i < nx; i++) cols.push(i);
        if (P(0.5, 0, 0)[2] > P(-0.5, 0, 0)[2]) cols.reverse();
        rows.forEach(function (j) {
          cols.forEach(function (i) {
            var X0 = i / nx - 0.5, X1 = (i + 1) / nx - 0.5, Y0 = j / ny - 0.5, Y1 = (j + 1) / ny - 0.5;
            var z00 = U[j][i], z10 = U[j][i + 1], z01 = U[j + 1][i], z11 = U[j + 1][i + 1];
            var p1 = P(X0, Y0, z00), p2 = P(X1, Y0, z10), p3 = P(X1, Y1, z11), p4 = P(X0, Y1, z01);
            var zm = (z00 + z10 + z01 + z11) / 4, slope = (z10 - z00 + z11 - z01) * 0.5 * nx / 6;
            var shade = Math.max(0.55, Math.min(1.15, 0.9 - 0.35 * slope));
            c.beginPath(); c.moveTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.lineTo(p3[0], p3[1]); c.lineTo(p4[0], p4[1]); c.closePath();
            c.fillStyle = cmap(zm, shade); c.fill();
            c.strokeStyle = c.fillStyle; c.lineWidth = 0.8; c.stroke();     // closes hairline seams
          });
          c.beginPath();                                                     // one mesh line per row
          for (var ii = 0; ii <= nx; ii++) { var pp = P(ii / nx - 0.5, j / ny - 0.5, U[j][ii]); if (ii) c.lineTo(pp[0], pp[1]); else c.moveTo(pp[0], pp[1]); }
          c.strokeStyle = "rgba(20,39,42,0.45)"; c.lineWidth = 0.8; c.stroke();
        });
        // front axes and labels
        c.strokeStyle = rgba(C.foam, 0.55); c.lineWidth = 1.2;
        var o0 = P(-0.5, -0.5, 0), ox1 = P(0.5, -0.5, 0), oy1 = P(-0.5, 0.5, 0);
        c.beginPath(); c.moveTo(o0[0], o0[1]); c.lineTo(ox1[0], ox1[1]); c.moveTo(o0[0], o0[1]); c.lineTo(oy1[0], oy1[1]); c.stroke();
        label(c, "x", ox1[0] + 6, ox1[1] + 4, f * 0.9, rgba(C.foam, 0.8), "left", 600);
        label(c, "t", oy1[0] - 8, oy1[1] + 2, f * 0.9, rgba(C.foam, 0.8), "right", 600);
        var zt = P(-0.5, 0.5, 0.9); label(c, "u", zt[0] - 6, zt[1], f * 0.9, rgba(C.foam, 0.8), "right", 600);
        label(c, "Jacobi elliptic wave  u = cn²(ξ | m)", 14, f + 6, f, C.sand, "left", 600);
        label(c, "m = " + (m > 0.9999 ? m.toFixed(6) : m.toFixed(3)), w - 14, f + 6, f, C.foam, "right", 600);
        var gx0 = w - 14 - w * 0.22, gx1 = w - 14, gy = 2 * f + 10;
        c.strokeStyle = rgba(C.foam, 0.25); c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(gx0, gy); c.lineTo(gx1, gy); c.stroke();
        c.strokeStyle = C.silt; c.beginPath(); c.moveTo(gx0, gy); c.lineTo(gx0 + (gx1 - gx0) * m, gy); c.stroke(); c.lineCap = "butt";
        label(c, m < 0.5 ? "close to a cosine wave" : (m > 0.99 ? "close to solitary waves" : "cnoidal wave"), 14, 2 * f + 14, f * 0.85, rgba(C.foam, 0.7));
      }
    };
  }

  /* ---------- 3. SEIR epidemic: the simulated curves ---------- */
  function biology() {
    // SEIR model, fractions of the population: S' = -beta S I, E' = beta S I - sigma E, I' = sigma E - gamma I, R' = gamma I.
    // Each run uses a different basic reproduction number R0 = beta / gamma; earlier runs stay faint for comparison.
    var R0s = [2.5, 3.5, 5.0], run = 0, sigma = 1 / 3, gamma = 1 / 5, D = 120, steps = 600, day = 0, hold = 0, sols = [];
    var COL = [C.tealLight, "#d9a441", C.sand, rgba(C.foam, 0.7)], NAMES = ["Susceptible", "Exposed", "Infectious", "Recovered"];
    function solve(R0) {
      var beta = R0 * gamma, S = 0.999, E = 0, I = 0.001, R = 0, dt = D / steps, out = [];
      for (var k = 0; k <= steps; k++) {
        out.push([S, E, I, R]);
        for (var q = 0; q < 20; q++) {
          var h = dt / 20, inf = beta * S * I;
          S -= h * inf; E += h * (inf - sigma * E); I += h * (sigma * E - gamma * I); R += h * gamma * I;
        }
      }
      return out;
    }
    R0s.forEach(function (r) { sols.push(solve(r)); });
    return {
      step: function (dt) {
        if (day >= D) { hold += dt; if (hold > 2.6) { hold = 0; day = 0; run = (run + 1) % R0s.length; } return; }
        day = Math.min(D, day + dt * 12);
      },
      draw: function (c, w, h) {
        var f = fs(w), x0 = 14 + f * 1.6, x1 = w - 14 - f * 6.6, y0 = 2 * f + 22, y1 = h - f - 14;
        function X(d) { return x0 + (x1 - x0) * d / D; }
        function Y(v) { return y1 - (y1 - y0) * v; }
        // grid and axes
        c.lineWidth = 1;
        [0.25, 0.5, 0.75, 1].forEach(function (v) { c.strokeStyle = rgba(C.foam, 0.08); c.beginPath(); c.moveTo(x0, Y(v)); c.lineTo(x1, Y(v)); c.stroke(); });
        c.strokeStyle = rgba(C.foam, 0.4); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0, y1); c.lineTo(x1, y1); c.stroke();
        [0, 30, 60, 90, 120].forEach(function (d) { label(c, String(d), X(d), y1 + f + 2, f * 0.75, rgba(C.foam, 0.5), "center"); });
        label(c, "days", x1 + 6, y1 + 3, f * 0.75, rgba(C.foam, 0.5), "left");
        ["0", "50%", "100%"].forEach(function (t, k) { label(c, t, x0 - 5, Y(k / 2) + f * 0.3, f * 0.72, rgba(C.foam, 0.5), "right"); });
        // earlier runs, faint
        for (var r = 0; r < R0s.length; r++) {
          if (r === run) continue;
          c.beginPath();
          sols[r].forEach(function (v, k) { var x = X(k * D / steps), y = Y(v[2]); if (k) c.lineTo(x, y); else c.moveTo(x, y); });
          c.strokeStyle = rgba(C.sand, 0.16); c.lineWidth = 1.2; c.stroke();
        }
        var sol = sols[run], kmax = Math.round(day / D * steps), tags = [];
        // shaded infectious area
        c.beginPath(); c.moveTo(X(0), Y(0));
        for (var k = 0; k <= kmax; k++) c.lineTo(X(k * D / steps), Y(sol[k][2]));
        c.lineTo(X(kmax * D / steps), Y(0)); c.closePath();
        c.fillStyle = rgba(C.sand, 0.14); c.fill();
        for (var q = 0; q < 4; q++) {
          c.beginPath();
          for (k = 0; k <= kmax; k++) { var x = X(k * D / steps), y = Y(sol[k][q]); if (k) c.lineTo(x, y); else c.moveTo(x, y); }
          if (q === 2) glow(c, COL[q], 2.8, rgba(C.sand, 0.18)); else { c.strokeStyle = COL[q]; c.lineWidth = 1.9; c.stroke(); }
          var ex = X(kmax * D / steps), ey = Y(sol[kmax][q]);
          c.beginPath(); c.arc(ex, ey, 3.2, 0, 6.283); c.fillStyle = COL[q]; c.fill();
          tags.push({ x: ex, ty: ey + f * 0.35, col: COL[q], text: NAMES[q] });
        }
        tags.sort(function (p, q2) { return q2.ty - p.ty; });            // bottom first, push upwards
        tags[0].ty = Math.min(tags[0].ty, y1 - 2);
        for (q = 1; q < tags.length; q++) if (tags[q - 1].ty - tags[q].ty < f * 1.1) tags[q].ty = tags[q - 1].ty - f * 1.1;
        tags.forEach(function (tg) { label(c, tg.text, tg.x + 8, tg.ty, f * 0.85, tg.col, "left", 600); });
        // peak marker once passed
        var pk = 0; for (k = 1; k <= steps; k++) if (sol[k][2] > sol[pk][2]) pk = k;
        if (kmax > pk + 4) {
          var px = X(pk * D / steps), py = Y(sol[pk][2]);
          c.setLineDash([3, 4]); c.strokeStyle = rgba(C.sand, 0.5); c.beginPath(); c.moveTo(px, py); c.lineTo(px, y1); c.stroke(); c.setLineDash([]);
          label(c, "peak: day " + Math.round(pk * D / steps) + ", " + Math.round(sol[pk][2] * 100) + "% infectious", px + 6, py - 8, f * 0.8, C.sand, "left", 600);
        }
        label(c, "SEIR epidemic model", 14, f + 6, f, C.sand, "left", 600);
        label(c, "R₀ = " + R0s[run].toFixed(1) + "   (faint lines: other R₀ values)", 14, 2 * f + 12, f * 0.85, rgba(C.foam, 0.72));
        label(c, "day " + Math.floor(day), w - 14, f + 6, f * 0.9, rgba(C.foam, 0.65), "right");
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
        var W = Math.max(70, Math.round(w / 4)), H = Math.max(44, Math.round(h / 4));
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

  /* ---------- 5. A neural network: signals flowing from inputs to outputs ---------- */
  function control() {
    var sizes = [4, 7, 7, 5, 2], W = [], t = 0, wave = 0, period = 2.2, act = [];
    for (var l = 0; l < sizes.length - 1; l++) {
      var Wl = [];
      for (var i = 0; i < sizes[l]; i++) { var row = []; for (var j = 0; j < sizes[l + 1]; j++) row.push(rnd(-1, 1)); Wl.push(row); }
      W.push(Wl);
    }
    function forward() {                          // a real forward pass on new random inputs
      act = [sizes[0] ? [] : []];
      act[0] = []; for (var i = 0; i < sizes[0]; i++) act[0].push(rnd(-1, 1));
      for (var l = 0; l < sizes.length - 1; l++) {
        var nxt = [];
        for (var j = 0; j < sizes[l + 1]; j++) { var z = 0; for (var i2 = 0; i2 < sizes[l]; i2++) z += W[l][i2][j] * act[l][i2]; nxt.push(Math.tanh(1.3 * z)); }
        act.push(nxt);
      }
    }
    forward();
    return {
      step: function (dt) { t += dt; wave += dt; if (wave > period) { wave -= period; forward(); } },
      draw: function (c, w, h) {
        var L = sizes.length, x0 = w * 0.12, x1 = w * 0.88, y0 = h * 0.14, y1 = h * 0.88, seg = period / (L - 0.4);
        function X(l) { return x0 + (x1 - x0) * l / (L - 1); }
        function Y(l, i) { return y0 + (y1 - y0) * (i + 0.5) / sizes[l] + (y1 - y0) * (0.5 - 0.5) ; }
        // edges, brightness from the weight times the signal it carries
        for (var l = 0; l < L - 1; l++) for (var i = 0; i < sizes[l]; i++) for (var j = 0; j < sizes[l + 1]; j++) {
          var s0 = Math.min(1, Math.abs(W[l][i][j] * act[l][i]));
          c.beginPath(); c.moveTo(X(l), Y(l, i)); c.lineTo(X(l + 1), Y(l + 1, j));
          c.strokeStyle = rgba(W[l][i][j] > 0 ? C.tealLight : C.silt, 0.06 + 0.22 * s0); c.lineWidth = 0.6 + 1.4 * s0; c.stroke();
        }
        // pulses travelling along the strongest edges of the layer that is active now
        var lw = Math.floor(wave / seg), fr = (wave - lw * seg) / seg;
        if (lw < L - 1) for (i = 0; i < sizes[lw]; i++) for (j = 0; j < sizes[lw + 1]; j++) {
          var st = Math.abs(W[lw][i][j] * act[lw][i]); if (st < 0.25) continue;
          var px = X(lw) + (X(lw + 1) - X(lw)) * fr, py = Y(lw, i) + (Y(lw + 1, j) - Y(lw, i)) * fr;
          c.beginPath(); c.arc(px, py, 2 + 2.5 * Math.min(1, st), 0, 6.283); c.fillStyle = rgba(C.sand, 0.35 + 0.6 * Math.min(1, st)); c.fill();
        }
        // neurons: light up once the signal has reached them
        for (l = 0; l < L; l++) for (i = 0; i < sizes[l]; i++) {
          var reached = l === 0 || lw >= l, a = reached ? Math.abs(act[l][i]) : 0, r = Math.max(4, Math.min(9, h / 34));
          c.beginPath(); c.arc(X(l), Y(l, i), r * 1.9, 0, 6.283); c.fillStyle = rgba(C.sand, 0.12 * a); c.fill();
          c.beginPath(); c.arc(X(l), Y(l, i), r, 0, 6.283);
          c.fillStyle = l === L - 1 ? rgba(C.silt, 0.35 + 0.65 * a) : rgba(l === 0 ? C.tealLight : C.sand, 0.22 + 0.78 * a); c.fill();
          c.lineWidth = 1.2; c.strokeStyle = rgba(C.foam, 0.35); c.stroke();
        }
        var f = fs(w);
        label(c, "inputs", X(0), y1 + f + 4, f * 0.82, rgba(C.foam, 0.6), "center");
        label(c, "hidden layers", (X(1) + X(L - 2)) / 2, y1 + f + 4, f * 0.82, rgba(C.foam, 0.6), "center");
        label(c, "outputs", X(L - 1), y1 + f + 4, f * 0.82, rgba(C.foam, 0.6), "center");
      }
    };
  }

  var MAKERS = {
    "plasma-waves": plasma, "evolution-equations": evolution, "mathematical-biology": biology,
    "relativistic-astrophysics": astro, "control-systems": control
  };

  // moment (in seconds) shown while an animation rests: the epidemic run complete,
  // the network with every neuron lit
  var STILL = { "mathematical-biology": 11, "control-systems": 6.5 };

  var scenes = [];
  document.querySelectorAll("canvas[data-anim]").forEach(function (cv) {
    var make = MAKERS[cv.getAttribute("data-anim")];
    if (!make || !cv.getContext) return;
    scenes.push({ cv: cv, ctx: cv.getContext("2d"), sim: make(), active: false, w: 0, h: 0 });
  });
  if (!scenes.length) return;

  function size(s) {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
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
    var secs = STILL[s.cv.getAttribute("data-anim")] || 5;   // start on a representative still frame
    for (var i = 0; i < secs * 30; i++) s.sim.step(1 / 30);
    paint(s);
  });

  // Each animation plays only while the mouse is over its card, or a finger is held on it;
  // otherwise it rests on a still frame. Only one runs at a time, so scrolling stays smooth.
  if (!reduce) {
    var last = null, lastDraw = 0, running = false, scrolling = false, scrollTimer = null;
    function loop(ts) {
      var any = scenes.some(function (s) { return s.active; });
      if (!any) { running = false; last = null; return; }
      requestAnimationFrame(loop);
      if (document.hidden || scrolling || ts - lastDraw < 32) return;
      var dt = last === null ? 0 : Math.min(0.05, (ts - last) / 1000); last = ts; lastDraw = ts;
      scenes.forEach(function (s) { if (s.active) { s.sim.step(dt); paint(s); } });
    }
    function setActive(s, on) {
      if (on) scenes.forEach(function (o) { o.active = o === s; }); else s.active = false;
      if (on && !running) { running = true; last = null; requestAnimationFrame(loop); }
    }
    window.addEventListener("scroll", function () {
      scrolling = true; clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () { scrolling = false; last = null; }, 180);
    }, { passive: true });
    scenes.forEach(function (s) {
      var box = s.cv.closest(".card, .field-tile, .fig, .pub-card") || s.cv.parentElement;
      box.classList.add("anim-host");
      if (window.PointerEvent) {                         // mouse or pen only; touch is handled below
        box.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") setActive(s, true); });
        box.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") setActive(s, false); });
      } else {
        box.addEventListener("mouseenter", function () { setActive(s, true); });
        box.addEventListener("mouseleave", function () { setActive(s, false); });
      }
      box.addEventListener("touchstart", function () { setActive(s, true); }, { passive: true });
      box.addEventListener("touchend", function () { setActive(s, false); }, { passive: true });
      box.addEventListener("touchcancel", function () { setActive(s, false); }, { passive: true });
      s.cv.addEventListener("contextmenu", function (e) { e.preventDefault(); });   // long-press menu would stop it
    });
  }

  var timer;
  window.addEventListener("resize", function () {
    clearTimeout(timer);
    timer = setTimeout(function () { scenes.forEach(function (s) { size(s); paint(s); }); }, 150);
  });
})();
