// Cartoon sprites, drawn with canvas shapes (no image files, so it loads instantly).
// All sprites are designed on a 48 px tile and scaled.

DX.Draw = (function () {
  function circle(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); }
  function ellipse(c, x, y, rx, ry, fill, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); }
  function rr(c, x, y, w, h, r, fill) {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    c.fillStyle = fill; c.fill();
  }
  function poly(c, pts, fill) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; } else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  function eyes(c, x, y, gap, r, color, t, look) {
    const blink = (Math.sin(t * 1.3 + x) > 0.985) ? 0.15 : 1;
    ellipse(c, x - gap, y, r, r * blink, '#fff');
    ellipse(c, x + gap, y, r, r * blink, '#fff');
    if (blink > 0.5) {
      circle(c, x - gap + (look || 0) * r * 0.4, y + r * 0.1, r * 0.55, color || '#1C1C1E');
      circle(c, x + gap + (look || 0) * r * 0.4, y + r * 0.1, r * 0.55, color || '#1C1C1E');
    }
  }
  function shadow(c, w) { ellipse(c, 0, 18, w, 5, 'rgba(0,0,0,0.28)'); }

  // ---------- hero ----------
  function hero(c, x, y, s, t, o) {
    o = o || {};
    const k = s / 48;
    c.save(); c.translate(x, y); c.scale(k, k);
    const walk = o.moving ? Math.sin(t * 14) : 0;
    const bob = o.moving ? Math.abs(Math.sin(t * 14)) * -2.5 : Math.sin(t * 2.4) * 0.8;
    shadow(c, 12);
    const dir = o.dir || 1;
    c.scale(dir, 1);
    c.translate(0, bob + (o.lunge ? -2 : 0));
    // legs
    rr(c, -7, 8 + walk * 1.5, 5, 9, 2, '#3A3A48');
    rr(c, 2, 8 - walk * 1.5, 5, 9, 2, '#3A3A48');
    // cape
    poly(c, [-9, -4, -14, 14, -2, 12], '#C0392B');
    // body (armor colour)
    rr(c, -9, -6, 18, 17, 6, o.armor || '#8C6A4A');
    rr(c, -9, 4, 18, 3, 1, '#5B3A1E');
    circle(c, 0, 5.5, 2, '#F2C14E');
    // shield arm
    ellipse(c, -9, 3, 5, 6.5, '#2E6FD8');
    ellipse(c, -9, 3, 2.5, 3.5, '#F2C14E');
    // sword
    c.save();
    c.translate(9, 2);
    c.rotate(o.swing ? -1.2 + o.swing * 2.4 : -0.5 + Math.sin(t * 2) * 0.05);
    rr(c, -1.6, -22, 3.2, 20, 1.5, o.weapon || '#B07A45');
    rr(c, -5, -3, 10, 3, 1.5, '#6B4A2B');
    rr(c, -1.5, 0, 3, 6, 1.5, '#4A3220');
    c.restore();
    // head
    circle(c, 0, -14, 10, '#F5C9A0');
    // helmet
    c.beginPath(); c.arc(0, -16, 10.5, Math.PI, 0); c.closePath(); c.fillStyle = '#C9CED6'; c.fill();
    rr(c, -11, -17, 22, 3, 1.5, '#AEB4BE');
    poly(c, [0, -30, -3, -25, 3, -25], '#E74C3C');
    eyes(c, 2, -12, 4, 2.2, '#1C1C1E', t, 1);
    c.restore();
  }

  // ---------- monsters ----------
  const M = {};
  M.skeleton = function (c, t, col) {
    const sway = Math.sin(t * 4) * 1.5;
    shadow(c, 11);
    rr(c, -6, 6, 4, 11, 2, col); rr(c, 2, 6, 4, 11, 2, col);
    rr(c, -8, -5, 16, 13, 4, shade(col, -0.1));
    for (let i = 0; i < 3; i++) rr(c, -6, -3 + i * 3.5, 12, 1.6, 1, shade(col, -0.35));
    rr(c, 8, -4 + sway, 3, 12, 1.5, col);
    rr(c, 9, -18 + sway, 2, 16, 1, '#8E8E93');
    circle(c, 0, -14, 10, col);
    rr(c, -6, -8, 12, 5, 2, col);
    circle(c, -4, -15, 3, '#2C2C3A'); circle(c, 4, -15, 3, '#2C2C3A');
    circle(c, -4, -15, 1, '#FF5A5A'); circle(c, 4, -15, 1, '#FF5A5A');
    for (let i = -4; i <= 4; i += 2.6) rr(c, i - 0.6, -7, 1.2, 3, 0.5, '#2C2C3A');
  };
  M.bat = function (c, t, col) {
    const flap = Math.sin(t * 16);
    c.translate(0, Math.sin(t * 5) * 4 - 6);
    ellipse(c, 0, 24, 8, 3, 'rgba(0,0,0,0.2)');
    poly(c, [-4, -2, -22, -10 - flap * 8, -18, 2, -12, -2, -8, 6], shade(col, -0.2));
    poly(c, [4, -2, 22, -10 - flap * 8, 18, 2, 12, -2, 8, 6], shade(col, -0.2));
    ellipse(c, 0, 0, 9, 10, col);
    poly(c, [-7, -7, -5, -16, -2, -8], col); poly(c, [7, -7, 5, -16, 2, -8], col);
    eyes(c, 0, -2, 3.5, 2.4, '#FF3B30', t);
    poly(c, [-2, 5, -1, 8, 0, 5], '#fff'); poly(c, [2, 5, 1, 8, 0, 5], '#fff');
  };
  M.ghost = function (c, t, col) {
    c.translate(0, Math.sin(t * 3) * 3 - 2);
    c.globalAlpha *= 0.88;
    ellipse(c, 0, 22, 9, 3, 'rgba(0,0,0,0.15)');
    c.beginPath(); c.moveTo(-12, 0); c.arc(0, -6, 12, Math.PI, 0);
    c.lineTo(12, 14);
    for (let i = 0; i < 4; i++) c.quadraticCurveTo(12 - i * 6 - 3, 10 + Math.sin(t * 6 + i) * 3, 12 - (i + 1) * 6, 14);
    c.closePath(); c.fillStyle = col; c.fill();
    ellipse(c, -4, -6, 2.6, 3.6, '#2C2C3A'); ellipse(c, 4, -6, 2.6, 3.6, '#2C2C3A');
    ellipse(c, 0, 2, 3, 2 + Math.sin(t * 4), '#2C2C3A');
  };
  M.goblin = function (c, t, col, o) {
    const step = Math.sin(t * 6) * 1.5;
    shadow(c, 11);
    rr(c, -7, 8 + step, 5, 9, 2, '#5B3A1E'); rr(c, 2, 8 - step, 5, 9, 2, '#5B3A1E');
    rr(c, -9, -4, 18, 14, 6, '#8B5A2B');
    poly(c, [-14, -14, -8, -10, -9, -6], col); poly(c, [14, -14, 8, -10, 9, -6], col);
    circle(c, 0, -11, 10, col);
    eyes(c, 0, -12, 4, 2.6, '#C0392B', t);
    rr(c, -4, -6, 8, 2, 1, '#2C2C3A');
    poly(c, [-3, -6, -2, -3, -1, -6], '#fff'); poly(c, [3, -6, 2, -3, 1, -6], '#fff');
    if (o.bomb) { circle(c, 11, 4, 6, '#2C2C3A'); rr(c, 10, -4, 2, 4, 1, '#8E8E93'); circle(c, 11, -5, 1.8 + Math.sin(t * 20) * 0.8, '#FFCC00'); }
    else { rr(c, 9, -10, 3, 20, 1.5, '#6B4A2B'); circle(c, 10.5, -11, 4, '#4A3220'); }
  };
  M.slime = function (c, t, col) {
    const sq = Math.sin(t * 5);
    ellipse(c, 0, 17, 14, 4, 'rgba(0,0,0,0.25)');
    c.beginPath();
    c.ellipse(0, 6 - sq * 2, 14 + sq * 2, 12 - sq * 2, 0, Math.PI, 0);
    c.lineTo(14 + sq * 2, 16); c.lineTo(-14 - sq * 2, 16); c.closePath();
    c.fillStyle = col; c.fill();
    ellipse(c, -6, 0 - sq * 2, 3, 2, 'rgba(255,255,255,0.5)');
    eyes(c, 0, 6 - sq * 2, 4.5, 2.8, '#1C1C1E', t);
  };
  M.wolf = function (c, t, col) {
    const run = Math.sin(t * 9) * 2;
    shadow(c, 15);
    ellipse(c, 0, 4, 15, 9, col);
    rr(c, -12, 8 + run, 4, 9, 2, shade(col, -0.15)); rr(c, 8, 8 - run, 4, 9, 2, shade(col, -0.15));
    poly(c, [-14, 0, -24, -6 + run, -16, 6], shade(col, -0.1));
    circle(c, 12, -5, 9, col);
    poly(c, [7, -12, 9, -20, 13, -12], shade(col, -0.15)); poly(c, [13, -12, 17, -20, 18, -10], shade(col, -0.15));
    ellipse(c, 20, -2, 6, 4, shade(col, -0.05));
    circle(c, 25, -3, 1.8, '#1C1C1E');
    circle(c, 13, -7, 2, '#0A84FF');
  };
  M.wisp = function (c, t, col) {
    c.translate(0, Math.sin(t * 4) * 4 - 6);
    const g = c.createRadialGradient(0, 0, 2, 0, 0, 22);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.4, col); g.addColorStop(1, 'rgba(127,219,255,0)');
    circle(c, 0, 0, 22, g);
    for (let i = 0; i < 3; i++) {
      const a = t * 3 + i * 2.1;
      circle(c, Math.cos(a) * 15, Math.sin(a) * 15, 2.4, '#fff');
    }
    eyes(c, 0, -1, 4, 2.2, '#25425A', t);
  };
  M.yeti = function (c, t, col) {
    const step = Math.sin(t * 4) * 1.5;
    shadow(c, 15);
    rr(c, -11, 8 + step, 8, 10, 4, shade(col, -0.1)); rr(c, 3, 8 - step, 8, 10, 4, shade(col, -0.1));
    ellipse(c, 0, 0, 16, 15, col);
    ellipse(c, -16, 2 + step, 5, 9, col); ellipse(c, 16, 2 - step, 5, 9, col);
    ellipse(c, 0, -6, 10, 8, '#9FC4DE');
    eyes(c, 0, -8, 4, 2.4, '#1C1C1E', t);
    rr(c, -5, -3, 10, 3, 1.5, '#25425A');
    poly(c, [-3, -3, -2, 0, -1, -3], '#fff'); poly(c, [3, -3, 2, 0, 1, -3], '#fff');
  };
  M.knight = function (c, t, col, o) {
    const step = Math.sin(t * 4) * 1.2;
    shadow(c, 13);
    rr(c, -8, 7 + step, 6, 10, 2, shade(col, -0.25)); rr(c, 2, 7 - step, 6, 10, 2, shade(col, -0.25));
    rr(c, -11, -6, 22, 16, 5, col);
    rr(c, -11, 2, 22, 3, 1, shade(col, -0.3));
    circle(c, 0, -14, 10, shade(col, 0.1));
    rr(c, -8, -15, 16, 3, 1.5, '#1C1C1E');
    circle(c, -3, -13.5, 1.3, o.glow || '#FF3B30'); circle(c, 3, -13.5, 1.3, o.glow || '#FF3B30');
    poly(c, [-2, -24, 2, -24, 0, -34], o.glow || '#C0392B');
    rr(c, 12, -22, 3, 26, 1.5, '#D7DCE4'); rr(c, 8, 2, 11, 3, 1.5, '#6B4A2B');
    ellipse(c, -12, 1, 6, 9, shade(col, -0.15)); ellipse(c, -12, 1, 2.5, 4, o.glow || '#C0392B');
  };
  M.gargoyle = function (c, t, col) {
    const flap = Math.sin(t * 6);
    c.translate(0, Math.sin(t * 3) * 2 - 2);
    shadow(c, 12);
    poly(c, [-6, -4, -24, -16 - flap * 6, -20, 4], shade(col, -0.2));
    poly(c, [6, -4, 24, -16 - flap * 6, 20, 4], shade(col, -0.2));
    ellipse(c, 0, 4, 11, 12, col);
    circle(c, 0, -12, 9, col);
    poly(c, [-7, -17, -10, -27, -3, -19], shade(col, -0.3)); poly(c, [7, -17, 10, -27, 3, -19], shade(col, -0.3));
    eyes(c, 0, -12, 3.6, 2.4, '#FF9500', t);
    rr(c, -4, -6, 8, 2, 1, '#2C2C3A');
  };
  M.mage = function (c, t, col, o) {
    const float = Math.sin(t * 3) * 2;
    shadow(c, 12);
    c.translate(0, float * 0.5);
    poly(c, [-13, 17, 13, 17, 7, -6, -7, -6], col);
    poly(c, [-13, 17, 0, 17, -4, 0], shade(col, -0.2));
    circle(c, 0, -12, 9, o.skull ? '#ECE6D6' : '#2C2C3A');
    poly(c, [-12, -12, 12, -12, 2, -36 + float, -2, -36 + float], shade(col, -0.15));
    rr(c, -13, -14, 26, 4, 2, shade(col, -0.25));
    if (o.skull) { circle(c, -3.5, -11, 2.4, '#2C2C3A'); circle(c, 3.5, -11, 2.4, '#2C2C3A'); circle(c, -3.5, -11, 1, '#B9A7FF'); circle(c, 3.5, -11, 1, '#B9A7FF'); }
    else { circle(c, -3.5, -11, 1.8, '#FFCC00'); circle(c, 3.5, -11, 1.8, '#FFCC00'); }
    rr(c, 13, -22, 2.5, 38, 1.2, '#6B4A2B');
    const g = c.createRadialGradient(14, -24, 1, 14, -24, 9);
    g.addColorStop(0, '#fff'); g.addColorStop(0.5, o.orb || '#B9A7FF'); g.addColorStop(1, 'rgba(185,167,255,0)');
    circle(c, 14, -24, 9 + Math.sin(t * 6), g);
  };
  M.imp = function (c, t, col) {
    c.translate(0, Math.sin(t * 7) * 3 - 4);
    ellipse(c, 0, 22, 8, 3, 'rgba(0,0,0,0.2)');
    for (let i = 0; i < 3; i++) {
      const f = (t * 3 + i * 0.33) % 1;
      circle(c, (i - 1) * 5, -14 - f * 14, 4 * (1 - f), 'rgba(255,204,0,' + (1 - f) + ')');
    }
    poly(c, [-5, 0, -18, -10, -12, 4], shade(col, -0.2)); poly(c, [5, 0, 18, -10, 12, 4], shade(col, -0.2));
    ellipse(c, 0, 2, 10, 11, col);
    poly(c, [-7, -6, -9, -16, -3, -8], '#FFCC00'); poly(c, [7, -6, 9, -16, 3, -8], '#FFCC00');
    eyes(c, 0, -1, 3.5, 2.5, '#1C1C1E', t);
    c.beginPath(); c.arc(0, 4, 4, 0.2, Math.PI - 0.2); c.strokeStyle = '#1C1C1E'; c.lineWidth = 1.5; c.stroke();
    poly(c, [0, 13, 4, 22, 8, 18, 5, 12], col);
  };
  M.drake = function (c, t, col, o) {
    const breathe = Math.sin(t * 3);
    shadow(c, 18);
    const wing = o.big ? 1.6 : 1;
    poly(c, [-4, -6, -26 * wing, -22 - breathe * 4, -22 * wing, 0, -14, -2], shade(col, -0.25));
    poly(c, [4, -6, 26 * wing, -22 - breathe * 4, 22 * wing, 0, 14, -2], shade(col, -0.25));
    ellipse(c, 0, 6, 15, 11, col);
    ellipse(c, 0, 9, 8, 7, '#F2C14E');
    poly(c, [-14, 10, -26, 16, -12, 16], col);
    circle(c, 0, -12, 10, col);
    ellipse(c, 0, -6, 7, 4.5, shade(col, 0.15));
    poly(c, [-7, -19, -12, -30, -3, -21], '#F2E2C4'); poly(c, [7, -19, 12, -30, 3, -21], '#F2E2C4');
    eyes(c, 0, -14, 4, 2.5, '#FFCC00', t);
    circle(c, -2, -6, 1, '#1C1C1E'); circle(c, 2, -6, 1, '#1C1C1E');
    rr(c, -6, 15, 5, 5, 2, shade(col, -0.2)); rr(c, 1, 15, 5, 5, 2, shade(col, -0.2));
  };
  M.golem = function (c, t, col) {
    const step = Math.sin(t * 3) * 1.2;
    shadow(c, 16);
    rr(c, -11, 8 + step, 8, 10, 3, shade(col, -0.15)); rr(c, 3, 8 - step, 8, 10, 3, shade(col, -0.15));
    rr(c, -14, -8, 28, 19, 6, col);
    rr(c, -21, -6 + step, 8, 16, 4, col); rr(c, 13, -6 - step, 8, 16, 4, col);
    const glow = 0.6 + Math.sin(t * 5) * 0.4;
    c.strokeStyle = 'rgba(255,140,66,' + glow + ')'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(-8, -6); c.lineTo(-2, 2); c.lineTo(-6, 8); c.moveTo(6, -6); c.lineTo(3, 3); c.stroke();
    rr(c, -8, -22, 16, 14, 4, shade(col, 0.1));
    rr(c, -6, -17, 12, 3, 1.5, 'rgba(255,140,66,' + glow + ')');
  };

  const BOSS_LOOK = {
    lich: { base: 'mage', opts: { skull: true, orb: '#B9A7FF' }, crown: '#F2C14E' },
    chief: { base: 'goblin', opts: {}, crown: '#F2C14E' },
    giant: { base: 'yeti', opts: {}, crown: '#7FDBFF' },
    shadow: { base: 'knight', opts: { glow: '#B061FF' }, crown: null },
    dragon: { base: 'drake', opts: { big: true }, crown: null }
  };

  function monster(c, type, x, y, s, t, o) {
    o = o || {};
    const def = DX.MONSTERS[type];
    const k = s / 48 * (def.boss ? 1.7 : 1) * (o.scale || 1);
    c.save(); c.translate(x, y); c.scale(k * (o.dir || 1), k);
    if (o.alpha !== undefined) c.globalAlpha = o.alpha;
    let base = type, opts = Object.assign({}, o);
    const look = BOSS_LOOK[type];
    if (look) { base = look.base; Object.assign(opts, look.opts); }
    if (type === 'bomber') { base = 'goblin'; opts.bomb = true; }
    if (look && type === 'shadow') {
      const g = c.createRadialGradient(0, -4, 4, 0, -4, 34);
      g.addColorStop(0, 'rgba(176,97,255,0.45)'); g.addColorStop(1, 'rgba(176,97,255,0)');
      circle(c, 0, -4, 34 + Math.sin(t * 3) * 3, g);
    }
    M[base](c, t, def.color, opts);
    if (look && look.crown) {
      const cy = base === 'mage' ? -36 : base === 'yeti' ? -18 : -21;
      poly(c, [-8, cy + 6, -8, cy - 2, -4, cy + 2, 0, cy - 5, 4, cy + 2, 8, cy - 2, 8, cy + 6], look.crown);
    }
    if (o.flash) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,255,255,' + o.flash + ')'; c.fillRect(-40, -50, 80, 80); }
    c.restore();
  }

  // ---------- objects ----------
  function chest(c, x, y, s, kind, open, t) {
    const k = s / 48;
    c.save(); c.translate(x, y); c.scale(k, k);
    ellipse(c, 0, 14, 16, 4, 'rgba(0,0,0,0.3)');
    const body = kind === 'wood' ? '#9A6233' : kind === 'gold' ? '#7A4A8C' : '#2E6FD8';
    const trim = kind === 'wood' ? '#C9A227' : '#F2C14E';
    rr(c, -15, -4, 30, 18, 3, body);
    rr(c, -15, 3, 30, 2.5, 1, trim);
    if (open) {
      poly(c, [-15, -4, 15, -4, 13, -16, -13, -16], shade(body, -0.25));
      ellipse(c, 0, -4, 12, 3, '#F2C14E');
    } else {
      const bob = Math.sin(t * 2) * 0.4;
      rr(c, -15, -14 + bob, 30, 11, 5, shade(body, 0.1));
      rr(c, -15, -6 + bob, 30, 2.5, 1, trim);
      rr(c, -3, -7 + bob, 6, 8, 2, trim);
      circle(c, 0, -3 + bob, 1.2, '#1C1C1E');
      if (kind !== 'wood') {
        const sp = (t * 1.5) % 1;
        c.globalAlpha = 1 - sp;
        star(c, 10, -16 - sp * 8, 3, '#FFF6C9');
        c.globalAlpha = 1;
      }
    }
    c.restore();
  }
  function star(c, x, y, r, fill) {
    poly(c, [x, y - r, x + r * 0.3, y - r * 0.3, x + r, y, x + r * 0.3, y + r * 0.3, x, y + r, x - r * 0.3, y + r * 0.3, x - r, y, x - r * 0.3, y - r * 0.3], fill);
  }
  function potion(c, x, y, s, t, color) {
    const k = s / 48;
    c.save(); c.translate(x, y + Math.sin(t * 3) * 2); c.scale(k, k);
    ellipse(c, 0, 14, 7, 2.5, 'rgba(0,0,0,0.25)');
    circle(c, 0, 4, 8, color || '#FF3B30');
    rr(c, -3, -9, 6, 8, 1.5, '#D6EAF8');
    rr(c, -4, -12, 8, 4, 1.5, '#8B5A2B');
    ellipse(c, -3, 1, 2, 3, 'rgba(255,255,255,0.6)');
    c.restore();
  }
  function coin(c, x, y, s, t) {
    const k = s / 48;
    c.save(); c.translate(x, y + Math.sin(t * 3 + x) * 1.5); c.scale(k, k);
    ellipse(c, 0, 12, 8, 2.5, 'rgba(0,0,0,0.25)');
    [[-5, 4], [5, 5], [0, -2]].forEach(function (p, i) {
      const w = Math.abs(Math.cos(t * 3 + i)) * 6 + 1.5;
      ellipse(c, p[0], p[1], w, 6, '#C9A227');
      ellipse(c, p[0], p[1], w * 0.7, 4.3, '#F2C14E');
    });
    c.restore();
  }
  return { hero: hero, monster: monster, chest: chest, potion: potion, coin: coin, star: star, rr: rr, circle: circle, ellipse: ellipse, poly: poly, shade: shade };
})();
