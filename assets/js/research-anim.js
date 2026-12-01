/*
 * Field animations for the MPB Lab website (homepage cards, Research page, area pages).
 * Each <canvas data-anim="..."> gets a small live simulation of its field's mathematics:
 *
 *   plasma-waves              head-on collision of two solitons: the wave now, and the collision in space-time
 *   evolution-equations       Burgers equation: a smooth wave steepening into a shock, drawn as a 3D space-time surface
 *   mathematical-biology      nerve impulses travelling along an axon (FitzHugh-Nagumo cable), drawn as a 3D surface
 *   relativistic-astrophysics an accretion disc around a compact star, with Doppler brightening and a lensed far side
 *   control-systems           a deep neural network: signals flowing from the inputs through hidden layers to the outputs
 *
 * Colours follow the site's "Bore" palette. Animations play while on screen (drawn in a
 * background thread where supported, see Engine) and show a still frame for visitors who
 * prefer reduced motion.
 */
(function () {
  "use strict";

  var IN_WORKER = typeof document === "undefined";
  var reduce = !IN_WORKER && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var BG = "#16292b";
  var C = { teal: "#4f8f86", tealLight: "#8cc2b6", silt: "#b08d57", sand: "#e9d9b8", foam: "#f4f6f2", deep: "#1f3d40", mid: "#2f6463" };
  // vivid accents for the animations: the river at night, lit up
  var V = { aqua: "#4fe3c8", gold: "#ffc35e", coral: "#ff7a5c", ice: "#eafff9", blue: "#3aa8e0" };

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
  function glow(c, color, width, haloColor) {      // cheap glow: wide additive strokes under a thin bright core
    c.save(); c.globalCompositeOperation = "lighter"; c.strokeStyle = haloColor;
    c.lineWidth = width * 6; c.stroke(); c.lineWidth = width * 2.6; c.stroke(); c.restore();
    c.strokeStyle = color; c.lineWidth = width; c.stroke();
  }
  function orb(c, x, y, r, color, a) {             // a soft glowing dot
    var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(color, a)); g.addColorStop(0.35, rgba(color, a * 0.45)); g.addColorStop(1, rgba(color, 0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill();
  }
  function motes(n) {                               // slow drifting specks of light behind a scene
    var m = []; for (var i = 0; i < n; i++) m.push({ x: Math.random(), y: Math.random(), v: rnd(0.004, 0.018), r: rnd(0.6, 1.8), p: rnd(0, 6.28) });
    return {
      step: function (dt) { m.forEach(function (q) { q.x += q.v * dt; q.p += dt * 1.7; if (q.x > 1.02) q.x = -0.02; }); },
      draw: function (c, w, h, color) {
        c.save(); c.globalCompositeOperation = "lighter";
        m.forEach(function (q) { c.fillStyle = rgba(color, 0.18 + 0.22 * Math.sin(q.p) * Math.sin(q.p)); c.beginPath(); c.arc(q.x * w, q.y * h, q.r, 0, 6.283); c.fill(); });
        c.restore();
      }
    };
  }
  function scratch(w, h) {
    if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
    var cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv;
  }
  function fs(w, k) { return Math.max(10, Math.min(15, w / (k || 34))); }


  /* ---------- 1. Head-on collision of two solitons ---------- */
  function plasma() {
    // Two solitary waves u = A sech^2((x - x_i)/W) travel towards each other, meet, and leave
    // with only a small phase shift (as in head-on collisions found with the PLK method).
    // The phase shift happens during the collision: before it the waves follow their free
    // paths (dashed), after it each lags behind its free path by a fixed distance.
    // Top: u(x) now. Bottom: the whole collision as a space-time picture (x across, time
    // down), with a line marking the current time.
    var A = 3, W = 1.6, L = 14, vel = 3, T = 9.4, shift = 1.8, t = 0, hold = 0, buf = null, bw = 0, bh = 0, dust = motes(34);
    function lag(tt) { return 0.5 * (1 + Math.tanh((tt - L / vel) * 2.2)) * shift; }   // 0 before, shift after
    function free(tt) { return [-L + vel * tt, L - vel * tt]; }                          // paths with no collision
    function pos(tt) { var s0 = lag(tt), q = free(tt); return [q[0] - s0, q[1] + s0]; }
    function bump(x, x0) { var q = Math.cosh((x - x0) / W); return A / (q * q); }
    function u(x, tt) { var p = pos(tt); return bump(x, p[0]) + bump(x, p[1]); }
    var SC = [[0, [16, 36, 44]], [0.25, [24, 92, 120]], [0.5, [60, 205, 185]], [0.75, [255, 195, 94]], [1, [255, 246, 228]]];
    function stc(v) {
      for (var k = 1; k < SC.length; k++) if (v <= SC[k][0]) {
        var a = SC[k - 1], b = SC[k], f = (v - a[0]) / (b[0] - a[0]);
        return [a[1][0] + (b[1][0] - a[1][0]) * f, a[1][1] + (b[1][1] - a[1][1]) * f, a[1][2] + (b[1][2] - a[1][2]) * f];
      }
      return SC[SC.length - 1][1];
    }
    return {
      step: function (dt) { dust.step(dt); if (t >= T) { hold += dt; if (hold > 0.8) { hold = 0; t = 0; } return; } t = Math.min(T, t + dt); },
      draw: function (c, w, h) {
        var f = fs(w), x0 = 14 + f * 1.6, x1 = w - 14 - f * 0.8;
        var yt = f * 2.4 + 8, yb = h * 0.56, s0 = h * 0.64, s1 = h - 10;
        function X(x) { return x0 + (x1 - x0) * (x + 20) / 40; }
        function Y(v) { return yb - (yb - yt) * v / 7; }
        dust.draw(c, w, h, V.aqua);
        // axes and grid
        c.lineWidth = 1;
        [2, 4, 6].forEach(function (v) {
          c.strokeStyle = rgba(C.foam, 0.07); c.beginPath(); c.moveTo(x0, Y(v)); c.lineTo(x1, Y(v)); c.stroke();
          label(c, String(v), x0 - 6, Y(v) + f * 0.3, f * 0.72, rgba(C.foam, 0.5), "right");
        });
        [-10, 0, 10].forEach(function (x) { c.strokeStyle = rgba(C.foam, 0.07); c.beginPath(); c.moveTo(X(x), yt); c.lineTo(X(x), yb); c.stroke(); });
        c.strokeStyle = rgba(C.foam, 0.45); c.beginPath(); c.moveTo(x0, yb); c.lineTo(x1, yb); c.stroke();
        [-20, -10, 0, 10, 20].forEach(function (x) { label(c, String(x), X(x), yb + f + 1, f * 0.72, rgba(C.foam, 0.5), "center"); });
        label(c, "u", x0 - 6, yt - 4, f * 0.85, rgba(C.foam, 0.7), "right", 600);
        label(c, "x", x1, yb - 5, f * 0.85, rgba(C.foam, 0.7), "right", 600);
        // dashed: where each wave would be without the collision (appears once they part ways)
        var pf = free(t), lg0 = lag(t), col = [V.aqua, V.gold], n = Math.min(220, Math.round((x1 - x0) / 2)), i, x, k;
        if (lg0 > 0.05) {
          c.setLineDash([4, 4]); c.lineWidth = 1.3;
          for (k = 0; k < 2; k++) {
            c.beginPath();
            for (i = 0; i <= n; i++) { x = -20 + 40 * i / n; var yy = Y(bump(x, pf[k])); if (i) c.lineTo(X(x), yy); else c.moveTo(X(x), yy); }
            c.strokeStyle = rgba(col[k], 0.85 * Math.min(1, lg0 / 0.6)); c.stroke();
          }
          c.setLineDash([]);
        }
        // the wave now
        c.beginPath();
        for (i = 0; i <= n; i++) { x = -20 + 40 * i / n; var y = Y(u(x, t)); if (i) c.lineTo(X(x), y); else c.moveTo(X(x), y); }
        var lg = c.createLinearGradient(x0, 0, x1, 0);
        lg.addColorStop(0, V.aqua); lg.addColorStop(0.5, V.ice); lg.addColorStop(1, V.gold);
        glow(c, lg, 2.4, rgba(V.gold, 0.16));
        // glowing crests
        var pc = pos(t);
        c.save(); c.globalCompositeOperation = "lighter";
        if (Math.abs(pc[1] - pc[0]) > 2.5) { orb(c, X(pc[0]), Y(u(pc[0], t)), 22, V.aqua, 0.8); orb(c, X(pc[1]), Y(u(pc[1], t)), 22, V.gold, 0.8); }
        else orb(c, X((pc[0] + pc[1]) / 2), Y(u((pc[0] + pc[1]) / 2, t)), 34, V.ice, 0.9);
        c.restore();
        // direction arrows over the two pulses (until they meet)
        var p = pos(t), apart = Math.abs(p[1] - p[0]) > 4.5;
        if (apart) [[p[0], 1, col[0]], [p[1], -1, col[1]]].forEach(function (q) {
          var ax = X(q[0]), ay = Y(A) - 12, dx = 9 * q[1];
          c.strokeStyle = q[2]; c.lineWidth = 1.6; c.beginPath(); c.moveTo(ax - dx, ay); c.lineTo(ax + dx, ay);
          c.moveTo(ax + dx - 4 * q[1], ay - 3.5); c.lineTo(ax + dx, ay); c.lineTo(ax + dx - 4 * q[1], ay + 3.5); c.stroke();
        });
        // the phase shift, marked once the waves have separated after the collision
        if (lg0 > 0.4 && apart) {
          var pa = pos(t);
          for (k = 0; k < 2; k++) {
            var xa = X(pa[k]), xb = X(pf[k]), yy3 = Y(A) - 30;
            c.strokeStyle = rgba(C.foam, 0.8); c.lineWidth = 1.1; c.beginPath();
            c.moveTo(xa, yy3 - 4); c.lineTo(xa, yy3 + 4); c.moveTo(xb, yy3 - 4); c.lineTo(xb, yy3 + 4);
            c.moveTo(xa, yy3); c.lineTo(xb, yy3); c.stroke();
            label(c, "phase shift", (xa + xb) / 2, yy3 - 7, f * 0.7, rgba(C.foam, 0.85), "center");
          }
        }
        // space-time picture, built once per size
        var BW = Math.max(40, Math.round((x1 - x0) / 2)), BH = Math.max(20, Math.round((s1 - s0) / 2));
        if (!buf || bw !== BW || bh !== BH) {
          bw = BW; bh = BH; buf = scratch(BW, BH);
          var bc = buf.getContext("2d"), img = bc.createImageData(BW, BH), d = img.data;
          for (var r = 0; r < BH; r++) for (var q2 = 0; q2 < BW; q2++) {
            var v = Math.min(1, u(-20 + 40 * q2 / (BW - 1), T * r / (BH - 1)) / (1.6 * A)), o = 4 * (r * BW + q2);
            var cc = stc(v); d[o] = cc[0]; d[o + 1] = cc[1]; d[o + 2] = cc[2]; d[o + 3] = 255;
          }
          bc.putImageData(img, 0, 0);
        }
        c.imageSmoothingEnabled = true; c.drawImage(buf, x0, s0, x1 - x0, s1 - s0);
        // dashed straight lines: the free paths; after the crossing the bright tracks run beside them
        c.setLineDash([4, 4]); c.lineWidth = 1.2;
        for (k = 0; k < 2; k++) {
          c.beginPath(); c.moveTo(X(free(0)[k]), s0); c.lineTo(X(free(T)[k]), s1);
          c.strokeStyle = rgba(col[k], 0.85); c.stroke();
        }
        c.setLineDash([]);
        // current time
        var ty = s0 + (s1 - s0) * t / T;
        c.beginPath(); c.moveTo(x0, ty); c.lineTo(x1, ty); glow(c, V.ice, 1.4, rgba(V.aqua, 0.14));
        c.fillStyle = C.foam; c.beginPath(); c.moveTo(x0 - 1, ty - 5); c.lineTo(x0 + 7, ty); c.lineTo(x0 - 1, ty + 5); c.closePath(); c.fill();
        label(c, "t", x0 - 6, s0 + f * 0.8, f * 0.85, rgba(C.foam, 0.7), "right", 600);
        label(c, "Head-on collision of two solitons", 14, f + 6, f, V.gold, "left", 600);
        label(c, "t = " + t.toFixed(1), w - 14, f + 6, f * 0.85, rgba(C.foam, 0.65), "right");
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
    var T = 0, Tcycle = 16, nx = 54, ny = 24, colCache = {};
    function mOf(tt) {
      var q = 0.5 - 0.5 * Math.cos(2 * Math.PI * tt / Tcycle);
      return q < 0.8 ? 0.95 * q / 0.8 : 1 - 0.05 * Math.pow(10, -5 * (q - 0.8) / 0.2);
    }
    var stops = [[0, [18, 52, 78]], [0.28, [28, 110, 128]], [0.52, [52, 200, 176]], [0.74, [255, 195, 94]], [0.9, [255, 140, 92]], [1, [255, 240, 214]]];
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
        nx = w < 520 ? 40 : 54; ny = w < 520 ? 18 : 24;          // lighter mesh on phones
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
        label(c, "Jacobi elliptic wave  u = cn²(ξ | m)", 14, f + 6, f, V.gold, "left", 600);
        label(c, "m = " + (m > 0.9999 ? m.toFixed(6) : m.toFixed(3)), w - 14, f + 6, f, C.foam, "right", 600);
        var gx0 = w - 14 - w * 0.22, gx1 = w - 14, gy = 2 * f + 10;
        c.strokeStyle = rgba(C.foam, 0.25); c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(gx0, gy); c.lineTo(gx1, gy); c.stroke();
        var mg = c.createLinearGradient(gx0, 0, gx1, 0); mg.addColorStop(0, V.aqua); mg.addColorStop(1, V.gold);
        c.strokeStyle = mg; c.beginPath(); c.moveTo(gx0, gy); c.lineTo(gx0 + (gx1 - gx0) * m, gy); c.stroke(); c.lineCap = "butt";
        label(c, m < 0.5 ? "close to a cosine wave" : (m > 0.99 ? "close to solitary waves" : "cnoidal wave"), 14, 2 * f + 14, f * 0.85, rgba(C.foam, 0.7));
      }
    };
  }

  /* ---------- 3. SEIR epidemic: the simulated curves ---------- */
  function biology() {
    // SEIR model, fractions of the population: S' = -beta S I, E' = beta S I - sigma E, I' = sigma E - gamma I, R' = gamma I.
    // Each run uses a different basic reproduction number R0 = beta / gamma; earlier runs stay faint for comparison.
    var R0s = [2.5, 3.5, 5.0], run = 0, sigma = 1 / 3, gamma = 1 / 5, D = 120, steps = 600, day = 0, hold = 0, sols = [];
    var COL = [V.aqua, V.gold, V.coral, "#b9c7ff"], NAMES = ["Susceptible", "Exposed", "Infectious", "Recovered"];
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
        label(c, "days", x1 + f * 1.4, y1 + f + 2, f * 0.75, rgba(C.foam, 0.5), "left");
        ["0", "50%", "100%"].forEach(function (t, k) { label(c, t, x0 - 5, Y(k / 2) + f * 0.3, f * 0.72, rgba(C.foam, 0.5), "right"); });
        // earlier runs, faint
        for (var r = 0; r < R0s.length; r++) {
          if (r === run) continue;
          c.beginPath();
          sols[r].forEach(function (v, k) { var x = X(k * D / steps), y = Y(v[2]); if (k) c.lineTo(x, y); else c.moveTo(x, y); });
          c.strokeStyle = rgba(V.coral, 0.22); c.lineWidth = 1.2; c.stroke();
        }
        var sol = sols[run], kmax = Math.round(day / D * steps), tags = [];
        // shaded infectious area
        c.beginPath(); c.moveTo(X(0), Y(0));
        for (var k = 0; k <= kmax; k++) c.lineTo(X(k * D / steps), Y(sol[k][2]));
        c.lineTo(X(kmax * D / steps), Y(0)); c.closePath();
        var ig = c.createLinearGradient(0, y0, 0, y1); ig.addColorStop(0, rgba(V.coral, 0.45)); ig.addColorStop(1, rgba(V.coral, 0.04));
        c.fillStyle = ig; c.fill();
        for (var q = 0; q < 4; q++) {
          c.beginPath();
          for (k = 0; k <= kmax; k++) { var x = X(k * D / steps), y = Y(sol[k][q]); if (k) c.lineTo(x, y); else c.moveTo(x, y); }
          glow(c, COL[q], q === 2 ? 2.8 : 2, rgba(COL[q], q === 2 ? 0.2 : 0.1));
          var ex = X(kmax * D / steps), ey = Y(sol[kmax][q]);
          c.save(); c.globalCompositeOperation = "lighter"; orb(c, ex, ey, 14, COL[q], 0.8); c.restore();
          c.beginPath(); c.arc(ex, ey, 3.2, 0, 6.283); c.fillStyle = "#ffffff"; c.fill();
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
          c.setLineDash([3, 4]); c.strokeStyle = rgba(V.coral, 0.6); c.beginPath(); c.moveTo(px, py); c.lineTo(px, y1); c.stroke(); c.setLineDash([]);
          label(c, "peak: day " + Math.round(pk * D / steps) + ", " + Math.round(sol[pk][2] * 100) + "% infectious", px + 6, py - 8, f * 0.8, V.coral, "left", 600);
        }
        label(c, "SEIR epidemic model", 14, f + 6, f, V.gold, "left", 600);
        label(c, "R₀ = " + R0s[run].toFixed(1) + "   (faint lines: other R₀ values)", 14, 2 * f + 12, f * 0.85, rgba(C.foam, 0.72));
        label(c, "day " + Math.floor(day), w - 14, f + 6, f * 0.9, rgba(C.foam, 0.65), "right");
      }
    };
  }

  /* ---------- 4. Tidal deformation of two compact stars spiralling together ---------- */
  function astro() {
    // Two compact stars (drawn as cut-aways: core and shell, as in gravastar-like models) inspiral.
    // Each is stretched towards its companion by the tidal field; the stretch grows as (R/d)^3,
    // set by the tidal Love number. The gravitational-wave chirp (rising frequency and
    // amplitude) is drawn along the bottom.
    var t = 0, tc = 11, d0 = 1, hist = [], flash = 0;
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
        // the two stars
        var a = phase, R = S * 0.19, eps = Math.min(0.5, 0.09 * Math.pow(d0 / d, 2.4));
        [0, Math.PI].forEach(function (off, i) {
          var sx = cx + Math.cos(a + off) * d * S * 0.62, sy = cy + Math.sin(a + off) * d * S * 0.62 * 0.92;
          c.save(); c.translate(sx, sy); c.rotate(a + off);
          var g = c.createRadialGradient(0, 0, 0, 0, 0, R * 3.2);
          g.addColorStop(0, rgba(V.gold, 0.7)); g.addColorStop(0.3, rgba(V.coral, 0.25)); g.addColorStop(1, rgba(V.coral, 0));
          c.globalCompositeOperation = "lighter";
          c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, R * 3.2 * (1 + eps), R * 3.2 * (1 - eps / 2), 0, 0, 6.283); c.fill();
          c.globalCompositeOperation = "source-over";
          c.beginPath(); c.ellipse(0, 0, R * (1 + eps), R * (1 - eps / 2), 0, 0, 6.283);
          c.fillStyle = i ? "#1d7d86" : "#23908f"; c.fill();
          c.beginPath(); c.ellipse(0, 0, R * 0.62 * (1 + eps), R * 0.62 * (1 - eps / 2), 0, 0, 6.283);
          var cg = c.createRadialGradient(0, 0, 0, 0, 0, R * 0.62); cg.addColorStop(0, "#ffffff"); cg.addColorStop(0.5, V.gold); cg.addColorStop(1, V.coral);
          c.fillStyle = cg; c.fill();                                           // de Sitter-like core
          c.lineWidth = 1.6; c.strokeStyle = C.foam;                           // thin shell
          c.beginPath(); c.ellipse(0, 0, R * 0.8 * (1 + eps), R * 0.8 * (1 - eps / 2), 0, 0, 6.283); c.stroke();
          c.restore();
        });
        if (flash > 0) {
          var fl = c.createRadialGradient(cx, cy, 0, cx, cy, S * (0.3 + flash));
          fl.addColorStop(0, rgba("#ffffff", Math.max(0, 1 - flash / 2.2))); fl.addColorStop(0.4, rgba(V.gold, 0.5 * Math.max(0, 1 - flash / 2.2))); fl.addColorStop(1, rgba(V.coral, 0));
          c.fillStyle = fl; c.fillRect(0, 0, w, h);
        }
        // chirp
        var y0 = h - 22, amp = 14;
        c.strokeStyle = rgba(C.foam, 0.12); c.lineWidth = 1; c.beginPath(); c.moveTo(14, y0); c.lineTo(w - 14, y0); c.stroke();
        if (hist.length > 1) {
          c.beginPath();
          hist.forEach(function (q, i) { var x = 14 + (w - 28) * q[0] / tc, y = y0 - amp * 0.35 * q[1]; if (i) c.lineTo(x, y); else c.moveTo(x, y); });
          glow(c, V.gold, 1.6, rgba(V.gold, 0.14));
        }
        label(c, "Two compact stars, stretched by each other's tides", 14, f + 6, f, V.gold, "left", 600);
        label(c, "core and shell shown; the stretch is set by the tidal Love number", 14, 2 * f + 12, f * 0.85, rgba(C.foam, 0.7));
        label(c, "gravitational-wave chirp", w - 14, y0 - amp - 4, f * 0.8, rgba(V.gold, 0.9), "right");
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
        // edges: aqua for positive weights, coral for negative; brighter when they carry more signal
        for (var l = 0; l < L - 1; l++) for (var i = 0; i < sizes[l]; i++) for (var j = 0; j < sizes[l + 1]; j++) {
          var s0 = Math.min(1, Math.abs(W[l][i][j] * act[l][i]));
          c.beginPath(); c.moveTo(X(l), Y(l, i)); c.lineTo(X(l + 1), Y(l + 1, j));
          c.strokeStyle = rgba(W[l][i][j] > 0 ? V.aqua : V.coral, 0.05 + 0.3 * s0); c.lineWidth = 0.6 + 1.6 * s0; c.stroke();
        }
        // signals: glowing comets with short tails, on the edges of the layer that is firing now
        var lw = Math.floor(wave / seg), fr = (wave - lw * seg) / seg;
        c.save(); c.globalCompositeOperation = "lighter";
        if (lw < L - 1) for (i = 0; i < sizes[lw]; i++) for (j = 0; j < sizes[lw + 1]; j++) {
          var st = Math.min(1, Math.abs(W[lw][i][j] * act[lw][i])); if (st < 0.22) continue;
          var col = W[lw][i][j] > 0 ? V.gold : V.coral;
          for (var k = 3; k >= 0; k--) {
            var ff = Math.max(0, fr - k * 0.05), px = X(lw) + (X(lw + 1) - X(lw)) * ff, py = Y(lw, i) + (Y(lw + 1, j) - Y(lw, i)) * ff;
            if (k) { c.beginPath(); c.arc(px, py, (1.6 + 2 * st) * (1 - k * 0.2), 0, 6.283); c.fillStyle = rgba(col, 0.3 * (1 - k * 0.25)); c.fill(); }
            else { orb(c, px, py, 7 + 7 * st, col, 0.9); c.beginPath(); c.arc(px, py, 1.6 + 1.4 * st, 0, 6.283); c.fillStyle = "#ffffff"; c.fill(); }
          }
        }
        c.restore();
        // neurons: glow once the signal has reached them
        for (l = 0; l < L; l++) for (i = 0; i < sizes[l]; i++) {
          var reached = l === 0 || lw >= l, a = reached ? Math.abs(act[l][i]) : 0, r = Math.max(4, Math.min(9, h / 34));
          var nc = l === 0 ? V.aqua : (l === L - 1 ? V.coral : V.gold);
          if (a > 0.05) { c.save(); c.globalCompositeOperation = "lighter"; orb(c, X(l), Y(l, i), r * 3.4, nc, 0.55 * a); c.restore(); }
          c.beginPath(); c.arc(X(l), Y(l, i), r, 0, 6.283);
          var ng = c.createRadialGradient(X(l) - r * 0.3, Y(l, i) - r * 0.3, 0, X(l), Y(l, i), r);
          ng.addColorStop(0, rgba("#ffffff", 0.25 + 0.75 * a)); ng.addColorStop(1, rgba(nc, 0.25 + 0.75 * a));
          c.fillStyle = ng; c.fill();
          c.lineWidth = 1.2; c.strokeStyle = rgba(nc, 0.6); c.stroke();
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
  var STILL = { "mathematical-biology": 11, "control-systems": 6.5, "plasma-waves": 2 };

  /* ---------- Engine ----------
   * Where the browser supports it (OffscreenCanvas), every animation is computed and drawn in a
   * background thread (a Web Worker running this same file). The page's own thread, which
   * handles scrolling, then does no animation work at all, so animations keep playing while
   * you scroll without making the page stutter. Older browsers draw on the page thread instead.
   */
  function makeScene(canvas, slug) {
    var make = MAKERS[slug]; if (!make) return null;
    var sc = { cv: canvas, ctx: canvas.getContext("2d"), sim: make(), slug: slug, visible: false, w: 0, h: 0, interval: 33, lastPaint: 0 };
    if (!sc.ctx) return null;
    var secs = STILL[slug] || 5;                                  // start on a representative frame
    for (var i = 0; i < secs * 30; i++) sc.sim.step(1 / 30);
    return sc;
  }
  function setSize(sc, w, h, dpr) {
    if (!w || !h) return;
    sc.w = w; sc.h = h; sc.cv.width = Math.round(w * dpr); sc.cv.height = Math.round(h * dpr);
    sc.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); sc.bg = null;
  }
  function paint(s) {
    if (!s.w || !s.h) return;
    if (!s.bg) {
      var g = s.ctx.createRadialGradient(s.w * 0.5, s.h * 0.42, 0, s.w * 0.5, s.h * 0.5, Math.max(s.w, s.h) * 0.75);
      g.addColorStop(0, "#1f4447"); g.addColorStop(0.6, BG); g.addColorStop(1, "#0c1a1c");
      s.bg = g;
    }
    s.ctx.lineJoin = "round";
    s.ctx.fillStyle = s.bg; s.ctx.fillRect(0, 0, s.w, s.h);
    s.sim.draw(s.ctx, s.w, s.h);
  }
  // Draw the visible scenes that are due. Each aims for 30 fps; a scene that is slow to draw on
  // this device is drawn less often. onePerTick: draw only the most overdue scene (page-thread mode).
  function tick(scenes, now, onePerTick) {
    var due = scenes.filter(function (s) { return s.visible && s.w && (!s.lastPaint || now - s.lastPaint >= s.interval); });
    if (onePerTick && due.length > 1) {
      due.sort(function (a, b) { return (a.lastPaint || -1e9) - (b.lastPaint || -1e9); }); due = [due[0]];
    }
    due.forEach(function (s) {
      var dt = s.lastPaint ? Math.min(0.1, (now - s.lastPaint) / 1000) : 0;
      s.lastPaint = now;
      var t0 = performance.now();
      s.sim.step(dt); paint(s);
      var cost = performance.now() - t0;
      s.interval = Math.max(33, Math.min(120, s.interval * 0.9 + cost * 4 * 0.1));
    });
  }

  /* ----- inside the background thread ----- */
  if (IN_WORKER) {
    var wScenes = {}, wList = [], pageHidden = false, still = false;
    if (self.FontFace && self.fonts) {                            // the site's typeface, for labels
      try {
        var ff = new FontFace("Archivo", "url(../fonts/archivo-latin-standard-normal.woff2)", { weight: "100 900" });
        self.fonts.add(ff); ff.load().then(function () { wList.forEach(paint); }, function () {});
      } catch (e) { /* system font is fine */ }
    }
    self.onmessage = function (e) {
      var m = e.data, sc = wScenes[m.id];
      if (m.type === "add") {
        sc = makeScene(m.canvas, m.slug); if (!sc) return;
        still = !!m.reduce; wScenes[m.id] = sc; wList.push(sc);
        setSize(sc, m.w, m.h, m.dpr); paint(sc);
      } else if (m.type === "size" && sc) { setSize(sc, m.w, m.h, m.dpr); paint(sc); }
      else if (m.type === "vis" && sc) { sc.visible = m.visible; sc.lastPaint = 0; }
      else if (m.type === "page") { pageHidden = m.hidden; wList.forEach(function (s) { s.lastPaint = 0; }); }
    };
    var raf = self.requestAnimationFrame ? self.requestAnimationFrame.bind(self) : function (f) { return setTimeout(function () { f(performance.now()); }, 16); };
    (function loop(now) {
      raf(loop);
      if (!still && !pageHidden) tick(wList, now, false);
    })(performance.now());
    return;
  }

  /* ----- on the page ----- */
  var canvases = Array.prototype.slice.call(document.querySelectorAll("canvas[data-anim]"));
  if (!canvases.length) return;
  function dprNow() { return Math.min(window.devicePixelRatio || 1, 1.5); }
  function offscreenOK() {
    try {
      return !!(window.Worker && window.OffscreenCanvas && HTMLCanvasElement.prototype.transferControlToOffscreen &&
        new OffscreenCanvas(1, 1).getContext("2d"));
    } catch (e) { return false; }
  }
  var src = document.currentScript && document.currentScript.src, worker = null;
  if (src && offscreenOK()) { try { worker = new Worker(src); } catch (e) { worker = null; } }

  var observe = function (cb) {
    if (!("IntersectionObserver" in window)) { canvases.forEach(function (cv, i) { cb(i, true); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { cb(canvases.indexOf(e.target), e.isIntersecting); });
    }, { rootMargin: "60px", threshold: 0 });
    canvases.forEach(function (cv) { io.observe(cv); });
  };
  var onResize = function (cb) {
    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(function (entries) { entries.forEach(function (e) { cb(canvases.indexOf(e.target)); }); });
      canvases.forEach(function (cv) { ro.observe(cv); });
    } else {
      var timer; window.addEventListener("resize", function () { clearTimeout(timer); timer = setTimeout(function () { canvases.forEach(function (cv, i) { cb(i); }); }, 150); });
    }
  };

  if (worker) {
    canvases.forEach(function (cv, i) {
      if (!MAKERS[cv.getAttribute("data-anim")]) return;
      var off = cv.transferControlToOffscreen();
      worker.postMessage({ type: "add", id: i, slug: cv.getAttribute("data-anim"), canvas: off, w: cv.clientWidth, h: cv.clientHeight, dpr: dprNow(), reduce: reduce }, [off]);
    });
    if (!reduce) {
      observe(function (i, vis) { worker.postMessage({ type: "vis", id: i, visible: vis }); });
      document.addEventListener("visibilitychange", function () { worker.postMessage({ type: "page", hidden: document.hidden }); });
    }
    onResize(function (i) { var cv = canvases[i]; worker.postMessage({ type: "size", id: i, w: cv.clientWidth, h: cv.clientHeight, dpr: dprNow() }); });
    return;
  }

  // Fallback: draw on the page thread, at most one canvas per screen refresh.
  var scenes = [];
  canvases.forEach(function (cv, i) {
    var sc = cv.getContext ? makeScene(cv, cv.getAttribute("data-anim")) : null;
    scenes[i] = sc; if (sc) { setSize(sc, cv.clientWidth, cv.clientHeight, dprNow()); paint(sc); }
  });
  var live = scenes.filter(Boolean);
  onResize(function (i) { var sc = scenes[i]; if (sc) { setSize(sc, sc.cv.clientWidth, sc.cv.clientHeight, dprNow()); paint(sc); } });
  if (!reduce) {
    observe(function (i, vis) { if (scenes[i]) { scenes[i].visible = vis; scenes[i].lastPaint = 0; } });
    (function frame(now) {
      requestAnimationFrame(frame);
      if (!document.hidden) tick(live, now, true);
    })(performance.now());
  }
})();
