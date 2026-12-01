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
    // 3D surface plot of the travelling cnoidal wave u(x, t) = cn^2(2K(m)(x - ct) | m) over x and t,
    // while the modulus m slowly sweeps from 0 to 1 and back.
    var T = 0, Tcycle = 16, nx = 64, ny = 30;
    function mOf(tt) {
      var q = 0.5 - 0.5 * Math.cos(2 * Math.PI * tt / Tcycle);
      return q < 0.8 ? 0.95 * q / 0.8 : 1 - 0.05 * Math.pow(10, -5 * (q - 0.8) / 0.2);
    }
    var stops = [[0, [31, 61, 64]], [0.3, [47, 100, 99]], [0.55, [79, 143, 134]], [0.78, [176, 141, 87]], [0.92, [233, 217, 184]], [1, [246, 247, 242]]];
    function cmap(v, sh) {
      v = Math.max(0, Math.min(1, v));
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
            c.strokeStyle = "rgba(20,39,42,0.35)"; c.lineWidth = 0.6; c.stroke();
          });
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
          if (q === 2) { c.save(); c.shadowColor = C.sand; c.shadowBlur = 8; }
          c.strokeStyle = COL[q]; c.lineWidth = q === 2 ? 2.8 : 1.9; c.stroke();
          if (q === 2) c.restore();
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

  /* ---------- 5. Control and machine learning: the lab's three papers as three short scenes ---------- */
  function control() {
    var t = 0, SCENE = 9, RED = "#e07a5f";
    // ---- scene 1: neural Lyapunov control (reversed Van der Pol: stable origin, region of attraction
    // bounded by an unstable limit cycle). The certified region {V < c} grows as training goes on.
    var cyc = [];
    (function () {
      var x = 2, y = 0, h = 0.005, i;
      for (i = 0; i < 6000; i++) { var dx = y, dy = -x + (1 - x * x) * y; x += h * dx; y += h * dy; }
      var ang0 = Math.atan2(y, x), prev = ang0, turned = 0;
      for (i = 0; i < 4000 && turned < 6.4; i++) {
        var dx2 = y, dy2 = -x + (1 - x * x) * y; x += h * dx2; y += h * dy2;
        var a2 = Math.atan2(y, x), da = a2 - prev; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
        turned += Math.abs(da); prev = a2; if (i % 6 === 0) cyc.push([x, y]);
      }
    })();
    function cycR(th) {                               // radius of the limit cycle in direction th
      var best = 0, bd = 9;
      cyc.forEach(function (p) { var d = Math.abs(Math.atan2(Math.sin(Math.atan2(p[1], p[0]) - th), Math.cos(Math.atan2(p[1], p[0]) - th))); if (d < bd) { bd = d; best = Math.hypot(p[0], p[1]); } });
      return best;
    }
    var rTab = []; for (var k = 0; k < 72; k++) rTab.push(cycR(k / 72 * 2 * Math.PI));
    var tr1 = [];
    function spawn1() { var a = rnd(0, 6.283), r = rnd(0.4, 2.9); return { x: r * Math.cos(a), y: r * Math.sin(a), pts: [], age: 0 }; }
    for (k = 0; k < 26; k++) { var q0 = spawn1(); q0.age = rnd(0, 3); tr1.push(q0); }
    // ---- scene 3: periodic signal, attacked measurements, naive vs secure estimate
    var meas = [], naive = 0, secure = 0, lastM = 0;
    function truth(tt) { var ph = tt * 0.9; return 0.55 * Math.sin(ph) + 0.25 * Math.sin(2 * ph + 0.6) + 0.12 * Math.sin(3 * ph + 1.4); }
    function scene1(c, w, h, f, T) {
      var epoch = Math.min(100, Math.floor(T / (SCENE - 1.5) * 100)), grow = 1 - Math.exp(-epoch / 28);
      var cx = w * 0.5, cy = h * 0.58, S = Math.min(w / 7.2, h / 5.2);
      // true region (dashed) and certified region (grows with training)
      c.setLineDash([4, 5]); c.strokeStyle = rgba(C.foam, 0.4); c.lineWidth = 1.2; c.beginPath();
      cyc.forEach(function (p, i) { var X = cx + S * p[0], Y = cy - S * p[1]; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }); c.closePath(); c.stroke(); c.setLineDash([]);
      c.beginPath();
      for (var i = 0; i <= 72; i++) {
        var th = i / 72 * 2 * Math.PI, rr = rTab[i % 72] * (0.18 + 0.74 * grow) * (1 + 0.06 * (1 - grow) * Math.sin(3 * th + T));
        var X = cx + S * rr * Math.cos(th), Y = cy - S * rr * Math.sin(th); if (i) c.lineTo(X, Y); else c.moveTo(X, Y);
      }
      c.closePath(); c.fillStyle = rgba(C.silt, 0.16 + 0.1 * grow); c.fill();
      c.save(); c.shadowColor = C.sand; c.shadowBlur = 8; c.strokeStyle = C.sand; c.lineWidth = 2; c.stroke(); c.restore();
      // trajectories of the system: inside the true region they spiral to rest, outside they escape
      tr1.forEach(function (p, j) {
        for (var s2 = 0; s2 < 3; s2++) { var dx = -p.y, dy = p.x + (p.x * p.x - 1) * p.y; p.x += 0.02 * dx; p.y += 0.02 * dy; }
        p.pts.push([p.x, p.y]); if (p.pts.length > 50) p.pts.shift(); p.age += 0.016;
        if (Math.hypot(p.x, p.y) > 3.4 || Math.hypot(p.x, p.y) < 0.04 || p.age > 7) tr1[j] = spawn1();
        var inside = Math.hypot(p.pts[0][0], p.pts[0][1]) < 2.0;
        for (var i2 = 1; i2 < p.pts.length; i2++) {
          c.beginPath(); c.moveTo(cx + S * p.pts[i2 - 1][0], cy - S * p.pts[i2 - 1][1]); c.lineTo(cx + S * p.pts[i2][0], cy - S * p.pts[i2][1]);
          c.strokeStyle = rgba(inside ? C.tealLight : RED, 0.08 + 0.6 * i2 / p.pts.length); c.lineWidth = 1.4; c.stroke();
        }
      });
      c.beginPath(); c.arc(cx, cy, 4.5, 0, 6.283); c.fillStyle = C.foam; c.fill();
      label(c, "training epoch " + epoch, w - 14, h - 12, f * 0.85, rgba(C.foam, 0.75), "right", 600);
      label(c, "shaded = proven safe, dashed = true limit", 14, h - 12, f * 0.75, rgba(C.foam, 0.6));
    }
    function scene2(c, w, h, f, T) {
      // a vehicle follows a winding reference inside walls; each moment it predicts several futures
      // over a horizon, rejects those that would hit a wall, and takes the best one
      var top = 2 * f + 26, bot = h - 18, mid = (top + bot) / 2, half = (bot - top) * 0.42, v = 1.1, carX = w * 0.22;
      function ref(x) { return mid + half * 0.62 * Math.sin(x * 0.011 + T * v) + half * 0.18 * Math.sin(x * 0.027 + T * v * 1.7); }
      function wallU(x) { return ref(x) - half * 0.55; } function wallL(x) { return ref(x) + half * 0.55; }
      c.fillStyle = rgba(RED, 0.10);
      c.beginPath(); c.moveTo(0, top - 6); for (var x = 0; x <= w; x += 6) c.lineTo(x, wallU(x)); c.lineTo(w, top - 6); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(0, bot + 12); for (x = 0; x <= w; x += 6) c.lineTo(x, wallL(x)); c.lineTo(w, bot + 12); c.closePath(); c.fill();
      c.strokeStyle = rgba(RED, 0.55); c.lineWidth = 1.5;
      c.beginPath(); for (x = 0; x <= w; x += 6) { if (x) c.lineTo(x, wallU(x)); else c.moveTo(x, wallU(x)); } c.stroke();
      c.beginPath(); for (x = 0; x <= w; x += 6) { if (x) c.lineTo(x, wallL(x)); else c.moveTo(x, wallL(x)); } c.stroke();
      c.setLineDash([3, 6]); c.strokeStyle = rgba(C.foam, 0.35); c.lineWidth = 1;
      c.beginPath(); for (x = 0; x <= w; x += 6) { if (x) c.lineTo(x, ref(x)); else c.moveTo(x, ref(x)); } c.stroke(); c.setLineDash([]);
      var carY = ref(carX) + half * 0.22 * Math.sin(T * 2.3), H = w * 0.5, best = null, bestCost = 1e9, cands = [];
      for (var k = -3; k <= 3; k++) {
        var rate = 0.012 + 0.004 * (k + 3), bend = k * half * 0.3, pts = [], ok = true, cost = 0;
        for (var s2 = 0; s2 <= 24; s2++) {
          var xx = carX + H * s2 / 24, e = Math.exp(-rate * (xx - carX)), yy = ref(xx) + (carY - ref(carX)) * e + bend * Math.sin(Math.PI * s2 / 24);
          pts.push([xx, yy]); if (yy < wallU(xx) + 3 || yy > wallL(xx) - 3) ok = false; cost += Math.abs(yy - ref(xx));
        }
        cands.push([pts, ok]); if (ok && cost < bestCost) { bestCost = cost; best = pts; }
      }
      cands.forEach(function (cd) {
        if (cd[0] === best) return;
        c.beginPath(); cd[0].forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
        c.strokeStyle = cd[1] ? rgba(C.tealLight, 0.35) : rgba(RED, 0.45); c.lineWidth = 1.2; c.stroke();
      });
      if (best) {
        c.beginPath(); best.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
        c.save(); c.shadowColor = C.sand; c.shadowBlur = 8; c.strokeStyle = C.sand; c.lineWidth = 2.6; c.stroke(); c.restore();
      }
      // path already travelled
      c.beginPath(); for (x = 0; x <= carX; x += 4) { var yy0 = ref(x) + half * 0.22 * Math.sin((T - (carX - x) / (w * 0.45)) * 2.3) * Math.exp(-(carX - x) * 0.004); if (x) c.lineTo(x, yy0); else c.moveTo(x, yy0); }
      c.strokeStyle = rgba(C.foam, 0.7); c.lineWidth = 2; c.stroke();
      c.save(); c.shadowColor = C.foam; c.shadowBlur = 10; c.beginPath(); c.arc(carX, carY, 6.5, 0, 6.283); c.fillStyle = C.foam; c.fill(); c.restore();
      label(c, "gold: chosen plan   red: plans that break a constraint", 14, h - 6, f * 0.75, rgba(C.foam, 0.65));
    }
    function scene3(c, w, h, f, T, dt) {
      var top = 2 * f + 30, bot = h - 22, mid = (top + bot) / 2, amp = (bot - top) * 0.42, span = 9, now = T;
      function X(tt) { return w - 16 - (now - tt) / span * (w - 30); }
      function Y(v) { return mid - amp * v; }
      // the period split into polynomial pieces
      var P = 2 * Math.PI / 0.9, piece = P / 4;
      for (var tt = Math.floor((now - span) / piece) * piece; tt < now; tt += piece) {
        var k = Math.round(tt / piece); if (k % 2) continue;
        c.fillStyle = rgba(C.foam, 0.04); c.fillRect(X(tt), top - 4, X(tt + piece) - X(tt), bot - top + 8);
      }
      if (now - lastM > 0.18) {
        lastM = now; var attacked = Math.random() < 0.2, y = truth(now) + rnd(-0.06, 0.06) + (attacked ? (Math.random() < 0.5 ? -1 : 1) * rnd(0.6, 1.0) : 0);
        naive += 0.45 * (y - naive);
        var resid = y - secure; secure += 0.45 * (Math.abs(resid) > 0.3 ? 0.3 * Math.sign(resid) * 0.15 + (truth(now) - secure) * 0.6 : resid);
        meas.push([now, y, attacked, naive, secure]); if (meas.length > 80) meas.shift();
      }
      c.beginPath(); for (var i = 0; i <= 120; i++) { var t2 = now - span + span * i / 120; if (i) c.lineTo(X(t2), Y(truth(t2))); else c.moveTo(X(t2), Y(truth(t2))); }
      c.strokeStyle = rgba(C.foam, 0.85); c.lineWidth = 1.8; c.stroke();
      [[3, RED, 1.6, [5, 4]], [4, C.sand, 2.6, []]].forEach(function (sp) {
        c.setLineDash(sp[3]); c.beginPath();
        meas.forEach(function (m, j) { if (now - m[0] > span) return; if (j && now - meas[j - 1][0] <= span) c.lineTo(X(m[0]), Y(m[sp[0]])); else c.moveTo(X(m[0]), Y(m[sp[0]])); });
        c.strokeStyle = sp[1]; c.lineWidth = sp[2]; c.stroke(); c.setLineDash([]);
      });
      meas.forEach(function (m) {
        if (now - m[0] > span) return;
        c.beginPath(); c.arc(X(m[0]), Y(m[1]), m[2] ? 4 : 2.4, 0, 6.283);
        c.fillStyle = m[2] ? RED : rgba(C.tealLight, 0.8); c.fill();
      });
      var L = meas[meas.length - 1];
      if (L) {
        var tags = [[Y(truth(now)), "true state", rgba(C.foam, 0.9)], [Y(L[4]), "secure estimate", C.sand], [Y(L[3]), "fooled estimate", RED]];
        tags.sort(function (a, b) { return a[0] - b[0]; });
        for (i = 1; i < 3; i++) if (tags[i][0] - tags[i - 1][0] < f * 1.3) tags[i][0] = tags[i - 1][0] + f * 1.3;
        tags.forEach(function (tg) { label(c, tg[1], w - 18, tg[0] - 6, f * 0.8, tg[2], "right", 600); });
      }
      label(c, "red dots = false readings from an attacker", 14, h - 6, f * 0.75, rgba(C.foam, 0.6));
    }
    var TITLES = [
      ["1  A neural network learns where the system is safe", "neural Lyapunov control, also for fractional-order systems with memory"],
      ["2  Planning ahead within limits", "model predictive control, with a deep network and LMI constraints"],
      ["3  Seeing through a cyber-attack", "secure state estimation and tracking for periodic systems"]
    ];
    return {
      step: function (dt) { t += dt; this._dt = dt; },
      draw: function (c, w, h) {
        var f = fs(w), sc = Math.floor(t / SCENE) % 3, T = t % SCENE, fade = Math.min(1, T / 0.6, (SCENE - T) / 0.6);
        c.save(); c.globalAlpha = Math.max(0, fade);
        if (sc === 0) scene1(c, w, h, f, T); else if (sc === 1) scene2(c, w, h, f, T); else scene3(c, w, h, f, t, this._dt || 0.016);
        label(c, TITLES[sc][0], 14, f + 6, f, C.sand, "left", 700);
        label(c, TITLES[sc][1], 14, 2 * f + 12, f * 0.85, rgba(C.foam, 0.72));
        c.restore();
        for (var i = 0; i < 3; i++) { c.beginPath(); c.arc(w - 40 + i * 12, f + 2, 3.5, 0, 6.283); c.fillStyle = i === sc ? C.sand : rgba(C.foam, 0.25); c.fill(); }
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
