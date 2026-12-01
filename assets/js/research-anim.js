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
