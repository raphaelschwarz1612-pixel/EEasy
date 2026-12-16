// Last City – drawing the city, people and zombies (all drawn with code, no image files).
(function (LC) {
  'use strict';
  const D = LC.D, T = LC.T, G = LC.G;
  const WALL = 34;   // height of a building's front wall in pixels
  const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

  const R = LC.Render = { canvas: null, ctx: null, ground: null, sprites: {}, zoom: 1, dpr: 1, vw: 0, vh: 0, cam: { x: 0, y: 0 } };

  R.init = function (canvas) {
    R.canvas = canvas;
    R.ctx = canvas.getContext('2d');
    R.resize();
    window.addEventListener('resize', R.resize);
  };
  R.resize = function () {
    R.dpr = Math.min(2, window.devicePixelRatio || 1);
    R.vw = window.innerWidth; R.vh = window.innerHeight;
    R.canvas.width = Math.round(R.vw * R.dpr);
    R.canvas.height = Math.round(R.vh * R.dpr);
    R.canvas.style.width = R.vw + 'px';
    R.canvas.style.height = R.vh + 'px';
    R.zoom = LC.clamp(Math.min(R.vw, R.vh) / (11.5 * T), 0.72, 1.12);
  };

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  R.rr = rr;
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
    r = LC.clamp(r, 0, 255); g = LC.clamp(g, 0, 255); b = LC.clamp(b, 0, 255);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  R.shade = shade;
  function ellipseShadow(c, x, y, rx, ry, a) {
    c.fillStyle = 'rgba(20,30,20,' + (a || 0.22) + ')';
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill();
  }

  // ---------- ground (drawn once) ----------
  const GRASS = { A: '#A3CD72', B: '#9DC86E', C: '#A8D07A', D: '#9FCF86', E: '#93C66A' };
  R.buildGround = function () {
    const cw = D.W * T, chh = D.H * T;
    const g = document.createElement('canvas');
    g.width = cw; g.height = chh;
    const c = g.getContext('2d');
    const rnd = LC.seeded(4242);
    c.fillStyle = '#9DC86E'; c.fillRect(0, 0, cw, chh);
    D.DISTRICTS.forEach(function (d) { c.fillStyle = GRASS[d.id]; c.fillRect(d.x * T, d.y * T, (d.w + 1) * T, (d.h + 1) * T); });
    for (let i = 0; i < 9000; i++) {
      const x = rnd() * cw, y = rnd() * chh;
      c.fillStyle = rnd() < 0.55 ? 'rgba(60,110,30,0.16)' : 'rgba(255,255,230,0.14)';
      c.fillRect(x, y, 2, 4 + rnd() * 3);
    }
    // flower dots
    for (let i = 0; i < 700; i++) {
      c.fillStyle = ['#FFFFFF', '#FFD60A', '#FF9FB2'][Math.floor(rnd() * 3)];
      c.beginPath(); c.arc(rnd() * cw, rnd() * chh, 1.8, 0, Math.PI * 2); c.fill();
    }
    // paved lots under buildings
    D.BUILDINGS.forEach(function (b) {
      c.fillStyle = '#DCD6CA';
      rr(c, (b.x - 0.5) * T, (b.y - 0.5) * T, (b.w + 1) * T, (b.h + 1) * T, 10); c.fill();
    });
    // the fire station yard
    const z = D.BASE.zone;
    c.fillStyle = '#CFC8BA'; c.fillRect(z.x * T, z.y * T, z.w * T, z.h * T);
    c.strokeStyle = 'rgba(0,0,0,0.06)'; c.lineWidth = 1;
    for (let x = z.x * T; x < (z.x + z.w) * T; x += 40) { c.beginPath(); c.moveTo(x, z.y * T); c.lineTo(x, (z.y + z.h) * T); c.stroke(); }
    for (let y = z.y * T; y < (z.y + z.h) * T; y += 40) { c.beginPath(); c.moveTo(z.x * T, y); c.lineTo((z.x + z.w) * T, y); c.stroke(); }
    // sidewalks
    D.ROADS.forEach(function (r) {
      c.fillStyle = '#D8D1C3';
      c.fillRect((r.x - 1) * T, (r.y - 1) * T, (r.w + 2) * T, (r.h + 2) * T);
    });
    D.ROADS.forEach(function (r) {
      c.strokeStyle = 'rgba(120,110,95,0.25)'; c.lineWidth = 1;
      const x0 = (r.x - 1) * T, y0 = (r.y - 1) * T, x1 = (r.x + r.w + 1) * T, y1 = (r.y + r.h + 1) * T;
      for (let x = x0; x <= x1; x += 20) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 + T); c.moveTo(x, y1 - T); c.lineTo(x, y1); c.stroke(); }
      for (let y = y0; y <= y1; y += 20) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + T, y); c.moveTo(x1 - T, y); c.lineTo(x1, y); c.stroke(); }
      // kerb
      c.strokeStyle = '#BDB4A3'; c.lineWidth = 3;
      c.strokeRect(r.x * T, r.y * T, r.w * T, r.h * T);
    });
    // asphalt
    D.ROADS.forEach(function (r) { c.fillStyle = '#585E69'; c.fillRect(r.x * T, r.y * T, r.w * T, r.h * T); });
    for (let i = 0; i < 5000; i++) {
      const r = D.ROADS[Math.floor(rnd() * D.ROADS.length)];
      c.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.05)';
      c.fillRect((r.x + rnd() * r.w) * T, (r.y + rnd() * r.h) * T, 2, 2);
    }
    // lane markings
    c.strokeStyle = '#F2C94C'; c.lineWidth = 3; c.setLineDash([22, 18]);
    D.ROADS.forEach(function (r) {
      c.beginPath();
      if (r.v) { c.moveTo((r.x + r.w / 2) * T, r.y * T); c.lineTo((r.x + r.w / 2) * T, (r.y + r.h) * T); }
      else { c.moveTo(r.x * T, (r.y + r.h / 2) * T); c.lineTo((r.x + r.w) * T, (r.y + r.h / 2) * T); }
      c.stroke();
    });
    c.setLineDash([]);
    // intersections: clean asphalt + zebra crossings
    D.ROADS.filter(function (r) { return r.v; }).forEach(function (v) {
      D.ROADS.filter(function (r) { return !r.v; }).forEach(function (h) {
        const x0 = Math.max(v.x, h.x), x1 = Math.min(v.x + v.w, h.x + h.w), y0 = Math.max(v.y, h.y), y1 = Math.min(v.y + v.h, h.y + h.h);
        if (x1 <= x0 || y1 <= y0) return;
        c.fillStyle = '#585E69'; c.fillRect(x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
        c.fillStyle = 'rgba(255,255,255,0.85)';
        for (let i = 0; i < 6; i++) {
          const sx = x0 * T + 8 + i * ((x1 - x0) * T - 16) / 6;
          if (y0 > h.y - 0.1 && y0 * T - 34 > 0 && y0 > 0.5) c.fillRect(sx, y0 * T - 30, 12, 24);
          if (y1 * T + 30 < D.H * T) c.fillRect(sx, y1 * T + 6, 12, 24);
          const sy = y0 * T + 8 + i * ((y1 - y0) * T - 16) / 6;
          if (x0 > 0.5) c.fillRect(x0 * T - 30, sy, 24, 12);
          if (x1 < D.W - 0.5) c.fillRect(x1 * T + 6, sy, 24, 12);
        }
      });
    });
    // cracks
    c.strokeStyle = 'rgba(30,30,35,0.35)'; c.lineWidth = 1.4;
    for (let i = 0; i < 160; i++) {
      const r = D.ROADS[Math.floor(rnd() * D.ROADS.length)];
      let x = (r.x + rnd() * r.w) * T, y = (r.y + rnd() * r.h) * T;
      c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += (rnd() - 0.5) * 30; y += (rnd() - 0.5) * 30; c.lineTo(x, y); }
      c.stroke();
    }
    // leaves and paper
    for (let i = 0; i < 400; i++) {
      c.fillStyle = ['#C98B3B', '#E0B04B', '#FFFFFF', '#A0522D'][Math.floor(rnd() * 4)];
      c.save(); c.translate(rnd() * cw, rnd() * chh); c.rotate(rnd() * 3);
      c.fillRect(-3, -2, 6, 4); c.restore();
    }
    // park paths
    c.strokeStyle = '#E6D9B8'; c.lineWidth = 22; c.lineCap = 'round';
    c.beginPath(); c.moveTo(48 * T, 16 * T); c.quadraticCurveTo(54 * T, 13.5 * T, 60.5 * T, 15 * T); c.stroke();
    c.beginPath(); c.moveTo(80 * T, 16 * T); c.quadraticCurveTo(85 * T, 14 * T, 86 * T, 9.5 * T); c.stroke();
    c.lineCap = 'butt';
    // pond
    D.PROPS.filter(function (p) { return p.t === 'pond'; }).forEach(function (p) {
      c.fillStyle = '#7CC4E8';
      c.beginPath(); c.ellipse((p.x + p.w / 2) * T, (p.y + p.h / 2) * T, p.w / 2 * T + 6, p.h / 2 * T + 6, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#4FA3D9';
      c.beginPath(); c.ellipse((p.x + p.w / 2) * T, (p.y + p.h / 2) * T, p.w / 2 * T - 4, p.h / 2 * T - 4, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2;
      for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse((p.x + 1 + rnd() * (p.w - 2)) * T, (p.y + 1 + rnd() * (p.h - 2)) * T, 14, 5, 0, 0, Math.PI); c.stroke(); }
      c.fillStyle = '#5DAE4B';
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc((p.x + 1 + rnd() * (p.w - 2)) * T, (p.y + 1 + rnd() * (p.h - 2)) * T, 7, 0, Math.PI * 2); c.fill(); }
    });
    // fences (chain link)
    D.FENCES.forEach(function (f) {
      const x = f.x * T, y = f.y * T, w = f.w * T, h = f.h * T;
      c.fillStyle = 'rgba(40,40,40,0.18)'; c.fillRect(x + 4, y + h / 2 + 4, w, 6);
      c.strokeStyle = '#7D8794'; c.lineWidth = 1;
      const horiz = w > h;
      const len = horiz ? w : h;
      for (let i = 0; i < len; i += 8) {
        c.beginPath();
        if (horiz) { c.moveTo(x + i, y + 6); c.lineTo(x + i + 8, y + h - 6); c.moveTo(x + i + 8, y + 6); c.lineTo(x + i, y + h - 6); }
        else { c.moveTo(x + 6, y + i); c.lineTo(x + w - 6, y + i + 8); c.moveTo(x + w - 6, y + i); c.lineTo(x + 6, y + i + 8); }
        c.stroke();
      }
      c.fillStyle = '#5F6B78';
      for (let i = 0; i <= len; i += 80) { c.beginPath(); c.arc(horiz ? x + i : x + w / 2, horiz ? y + h / 2 : y + i, 4, 0, Math.PI * 2); c.fill(); }
    });
    R.ground = g;
  };

  // ---------- buildings (each drawn once into its own picture) ----------
  function buildingSprite(b) {
    if (R.sprites[b.id]) return R.sprites[b.id];
    const w = b.w * T, h = b.h * T;
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(w); cv.height = Math.ceil(h + WALL + 4);
    const c = cv.getContext('2d');
    const rnd = LC.seeded(b.id.split('').reduce(function (s, ch) { return s + ch.charCodeAt(0) * 31; }, 7));
    // front wall
    c.fillStyle = b.wall; c.fillRect(0, h - WALL, w, WALL + 2);
    c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, h + WALL - 6 - WALL + WALL, w, 4);
    // windows on the wall
    const nWin = Math.max(2, Math.floor(w / 46));
    for (let i = 0; i < nWin; i++) {
      const wx = (i + 0.5) * w / nWin - 9;
      if (b.side === 'b' && Math.abs(wx + 9 - w / 2) < 28) continue;
      c.fillStyle = '#2E3A4B'; rr(c, wx, h - WALL + 8, 18, 16, 3); c.fill();
      c.fillStyle = rnd() < 0.3 ? 'rgba(255,214,10,0.85)' : 'rgba(160,200,230,0.75)'; rr(c, wx + 2, h - WALL + 10, 14, 12, 2); c.fill();
      if (rnd() < 0.35) { c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.moveTo(wx + 4, h - WALL + 12); c.lineTo(wx + 12, h - WALL + 20); c.moveTo(wx + 11, h - WALL + 11); c.lineTo(wx + 7, h - WALL + 17); c.stroke(); }
    }
    if (b.side === 'b') {
      // door + sign
      c.fillStyle = '#3B2F2A'; rr(c, w / 2 - 14, h - WALL + 6, 28, WALL - 4, 3); c.fill();
      c.fillStyle = '#5A4A40'; c.fillRect(w / 2 - 1, h - WALL + 8, 2, WALL - 8);
      c.fillStyle = '#FFD60A'; c.beginPath(); c.arc(w / 2 + 8, h - WALL + 20, 2, 0, Math.PI * 2); c.fill();
    }
    // roof
    c.fillStyle = b.roof; rr(c, 0, 0, w, h - WALL + 2, 6); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.10)'; rr(c, 6, 6, w - 12, h - WALL - 10, 4); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 3; rr(c, 1.5, 1.5, w - 3, h - WALL - 1, 6); c.stroke();
    // roof things: AC units, vents, skylight
    const items = Math.floor(w * h / 9000) + 1;
    for (let i = 0; i < items; i++) {
      const rx = 14 + rnd() * (w - 60), ry = 14 + rnd() * (h - WALL - 54);
      const k = rnd();
      if (k < 0.45) {
        c.fillStyle = 'rgba(0,0,0,0.15)'; c.fillRect(rx + 4, ry + 4, 30, 22);
        c.fillStyle = '#E6E9EE'; rr(c, rx, ry, 30, 22, 3); c.fill();
        c.strokeStyle = '#A9B1BC'; c.lineWidth = 1.5; c.beginPath(); c.arc(rx + 15, ry + 11, 7, 0, Math.PI * 2); c.stroke();
      } else if (k < 0.7) {
        c.fillStyle = 'rgba(160,210,240,0.85)'; rr(c, rx, ry, 34, 22, 3); c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(rx + 6, ry + 16); c.lineTo(rx + 16, ry + 6); c.stroke();
      } else {
        c.fillStyle = 'rgba(0,0,0,0.12)'; c.beginPath(); c.ellipse(rx + 12, ry + 12, 14, 10, 0, 0, Math.PI * 2); c.fill();
      }
    }
    // name sign
    c.font = '700 13px ' + FONT;
    const tw = c.measureText(b.name).width + 18;
    const sy = b.side === 'b' ? h - WALL - 12 : 6;
    c.fillStyle = 'rgba(28,28,30,0.85)'; rr(c, w / 2 - tw / 2, sy, tw, 22, 6); c.fill();
    c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(b.name, w / 2, sy + 11.5);
    if (b.side === 't') {
      // awning over the back door
      c.fillStyle = '#FFFFFF'; rr(c, w / 2 - 22, -2, 44, 8, 3); c.fill();
      c.fillStyle = b.wall; for (let i = 0; i < 4; i++) c.fillRect(w / 2 - 22 + i * 11, -2, 5.5, 8);
    }
    R.sprites[b.id] = cv;
    return cv;
  }

  // ---------- people and zombies ----------
  R.person = function (c, x, y, o) {
    const s = o.scale || 1;
    const bob = o.moving ? Math.sin(o.walkT) * 2 : Math.sin(G.time * 2 + (o.seed || 0)) * 0.6;
    const leg = o.moving ? Math.sin(o.walkT) * 5 : 0;
    const back = o.dy < -0.4;
    const side = Math.abs(o.dx) > Math.abs(o.dy) ? Math.sign(o.dx) : 0;
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    ellipseShadow(c, 0, 0, 13, 5, 0.25);
    if (o.tilt) c.rotate(o.tilt);
    // legs
    c.fillStyle = o.pants;
    rr(c, -7, -12 + leg * 0.2, 6, 12 - Math.max(0, leg) * 0.3, 3); c.fill();
    rr(c, 1, -12 - leg * 0.2, 6, 12 + Math.min(0, leg) * 0.3, 3); c.fill();
    c.fillStyle = '#2B2B2B';
    c.fillRect(-7, -2 + leg * 0.2, 6, 2); c.fillRect(1, -2 - leg * 0.2, 6, 2);
    // backpack behind
    if (o.backpack && !back) { c.fillStyle = o.backpack; rr(c, -10, -28 + bob, 20, 14, 4); c.fill(); }
    // body
    c.fillStyle = o.shirt;
    rr(c, -10, -28 + bob, 20, 18, 7); c.fill();
    if (o.torn) {
      c.fillStyle = 'rgba(0,0,0,0.18)';
      c.beginPath(); c.moveTo(-10, -12 + bob); c.lineTo(-6, -15 + bob); c.lineTo(-2, -11 + bob); c.lineTo(3, -15 + bob); c.lineTo(7, -11 + bob); c.lineTo(10, -14 + bob); c.lineTo(10, -10 + bob); c.lineTo(-10, -10 + bob); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(-4, -24 + bob, 5, 3);
    }
    if (o.backpack && back) { c.fillStyle = o.backpack; rr(c, -9, -28 + bob, 18, 15, 4); c.fill(); c.fillStyle = 'rgba(0,0,0,0.15)'; c.fillRect(-6, -22 + bob, 12, 2); }
    // arms
    c.fillStyle = o.skin;
    if (o.zombie) {
      const reach = 8 + (o.lunge ? 6 : 0);
      const ax = side ? side * reach : 0, ay = side ? 0 : (back ? -4 : 4);
      c.fillStyle = o.shirt;
      rr(c, -14 + (side > 0 ? 6 : 0) + ax * 0.6, -25 + bob + ay, 7, 7, 3); c.fill();
      rr(c, 7 - (side < 0 ? 6 : 0) + ax * 0.6, -25 + bob + ay, 7, 7, 3); c.fill();
      c.fillStyle = o.skin;
      c.beginPath(); c.arc(-11 + (side > 0 ? 6 : 0) + ax * 1.2, -21 + bob + ay * 1.6, 4, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(11 - (side < 0 ? 6 : 0) + ax * 1.2, -21 + bob + ay * 1.6, 4, 0, Math.PI * 2); c.fill();
    } else {
      const sw = o.moving ? Math.sin(o.walkT) * 3 : 0;
      c.beginPath(); c.arc(-12, -17 + bob + sw, 4, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(12, -17 + bob - sw, 4, 0, Math.PI * 2); c.fill();
    }
    // head
    const hy = -38 + bob;
    c.fillStyle = o.skin;
    c.beginPath(); c.arc(0, hy, 11, 0, Math.PI * 2); c.fill();
    // hair
    c.fillStyle = o.hair || '#333';
    if (o.hairStyle !== 'none') {
      c.beginPath();
      if (back) { c.arc(0, hy, 11.5, 0, Math.PI * 2); }
      else { c.arc(0, hy - 2, 11.5, Math.PI * 1.02, Math.PI * 1.98); c.lineTo(10, hy - 3); c.quadraticCurveTo(0, hy - 8, -10, hy - 3); }
      c.fill();
      if (o.hairStyle === 'long') { rr(c, -12, hy - 4, 5, 16, 3); c.fill(); rr(c, 7, hy - 4, 5, 16, 3); c.fill(); }
      if (o.hairStyle === 'pony') { c.beginPath(); c.ellipse(back ? 0 : -side * 10, hy + 2, 4, 9, 0, 0, Math.PI * 2); c.fill(); }
      if (o.hairStyle === 'bun') { c.beginPath(); c.arc(0, hy - 12, 5, 0, Math.PI * 2); c.fill(); }
    }
    if (o.cap) { c.fillStyle = o.cap; c.beginPath(); c.arc(0, hy - 3, 11.5, Math.PI, 0); c.fill(); if (!back) { rr(c, -4 + side * 6, hy - 5, 14, 4, 2); c.fill(); } }
    // face
    if (!back) {
      const fx = side * 4;
      if (o.zombie) {
        c.fillStyle = '#FFFFFF';
        c.beginPath(); c.arc(fx - 4, hy + 1, 3.6, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(fx + 4.5, hy + 0.5, 2.8, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#1C1C1E';
        c.beginPath(); c.arc(fx - 3.5 + Math.sin(G.time * 3) * 0.8, hy + 1.5, 1.4, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(fx + 4.8, hy + 1, 1.1, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(fx - 3, hy + 6.5); c.lineTo(fx - 1, hy + 5.5); c.lineTo(fx + 1, hy + 6.5); c.lineTo(fx + 3, hy + 5.5); c.stroke();
      } else {
        c.fillStyle = '#1C1C1E';
        c.beginPath(); c.arc(fx - 3.8, hy + 1, 1.7, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(fx + 3.8, hy + 1, 1.7, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(255,120,120,0.35)';
        c.beginPath(); c.arc(fx - 6, hy + 4.5, 2.2, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(fx + 6, hy + 4.5, 2.2, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 1.3;
        c.beginPath(); c.arc(fx, hy + 4.5, 2.4, 0.2, Math.PI - 0.2); c.stroke();
      }
    }
    if (o.flash) {
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(-20, -60, 40, 62);
      c.globalCompositeOperation = 'source-over';
    }
    c.restore();
  };

  function drawWeapon(c, p) {
    const w = G.save.weapon;
    const ang = Math.atan2(p.dy, p.dx);
    let swing = 0;
    if (p.swingT > 0) swing = (1 - p.swingT / 0.22) * 2.2 - 1.1;
    if (p.spinT > 0) swing = (1 - p.spinT / 0.5) * Math.PI * 4;
    c.save();
    c.translate(p.x, p.y - 20);
    c.rotate(ang + swing);
    if (w) {
      const it = D.ITEMS[w];
      c.strokeStyle = w === 'crowbar' ? '#D33' : '#8B5A2B';
      c.lineWidth = w === 'crowbar' ? 4 : 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(8, 0); c.lineTo(36, 0); c.stroke();
      if (w === 'spikedbat') { c.strokeStyle = '#B0B6BE'; c.lineWidth = 2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(26 + i * 4, -3); c.lineTo(27 + i * 4, -8); c.moveTo(26 + i * 4, 3); c.lineTo(27 + i * 4, 8); c.stroke(); } }
      if (w === 'axe') { c.fillStyle = '#D9DEE4'; c.beginPath(); c.moveTo(30, -2); c.lineTo(40, -11); c.lineTo(42, 4); c.closePath(); c.fill(); c.fillStyle = it.color; c.fillRect(28, -3, 6, 6); }
      if (w === 'bat') { c.strokeStyle = '#C68642'; c.lineWidth = 8; c.beginPath(); c.moveTo(24, 0); c.lineTo(36, 0); c.stroke(); }
      c.lineCap = 'butt';
    }
    c.restore();
    if (p.swingT > 0) {
      const a0 = ang - 1.2, a1 = ang - 1.2 + (1 - p.swingT / 0.22) * 2.4;
      c.strokeStyle = 'rgba(255,255,255,' + (p.swingT / 0.22 * 0.8) + ')';
      c.lineWidth = 5;
      c.beginPath(); c.arc(p.x, p.y - 16, LC.weapon().reach, a0, a1); c.stroke();
    }
  }

  // ---------- props ----------
  function car(c, x, y, w, h, color, kind) {
    ellipseShadow(c, x + w / 2 + 4, y + h + 2, w / 2 + 2, 7, 0.25);
    c.fillStyle = shade(color, -40); rr(c, x, y + 6, w, h - 2, 9); c.fill();
    c.fillStyle = color; rr(c, x, y, w, h - 6, 9); c.fill();
    const vert = h > w;
    c.fillStyle = 'rgba(150,200,235,0.9)';
    if (vert) { rr(c, x + 5, y + h * 0.22, w - 10, h * 0.16, 4); c.fill(); rr(c, x + 5, y + h * 0.62, w - 10, h * 0.12, 4); c.fill(); }
    else { rr(c, x + w * 0.62, y + 5, w * 0.14, h - 16, 4); c.fill(); rr(c, x + w * 0.2, y + 5, w * 0.12, h - 16, 4); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,0.22)';
    if (vert) rr(c, x + 6, y + h * 0.4, w - 12, h * 0.2, 4); else rr(c, x + w * 0.34, y + 6, w * 0.26, h - 18, 4);
    c.fill();
    if (kind === 'police') { c.fillStyle = '#FF3B30'; c.fillRect(x + w * 0.42, y + 4, 6, h - 14); c.fillStyle = '#007AFF'; c.fillRect(x + w * 0.42 + 6, y + 4, 6, h - 14); }
    if (kind === 'ambulance') { c.fillStyle = '#FF3B30'; c.fillRect(x, y + h * 0.45 - 4, w, 5); c.fillRect(x + w * 0.4, y + 6, 6, h - 18); c.fillRect(x + w * 0.4 - 7, y + (h - 6) / 2 - 3, 20, 6); }
  }

  function tree(c, x, y, seed) {
    ellipseShadow(c, x + 6, y + 2, 26, 10, 0.25);
    c.fillStyle = '#7B4F2C'; rr(c, x - 4, y - 18, 8, 20, 3); c.fill();
    const sway = Math.sin(G.time * 1.2 + seed) * 1.5;
    c.fillStyle = '#4E9A3A'; c.beginPath(); c.arc(x + sway, y - 40, 26, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#5DB047'; c.beginPath(); c.arc(x - 9 + sway, y - 46, 17, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(x + 11 + sway, y - 42, 15, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.arc(x - 12 + sway, y - 54, 8, 0, Math.PI * 2); c.fill();
  }

  function drawProp(c, p) {
    const x = p.x * T, y = p.y * T;
    switch (p.t) {
      case 'car': if (p.dir === 'v') car(c, x, y - 10, 1.3 * T, 2.6 * T + 10, p.color); else car(c, x, y - 10, 2.6 * T, 1.3 * T + 10, p.color); break;
      case 'police': car(c, x, y - 10, 2.6 * T, 1.3 * T + 10, '#F5F7FA', 'police'); break;
      case 'ambulance': car(c, x, y - 12, 3 * T, 1.4 * T + 12, '#FFFFFF', 'ambulance'); break;
      case 'truck': {
        ellipseShadow(c, x + 36, y + 3.8 * T + 2, 36, 8, 0.25);
        c.fillStyle = '#B91C1C'; rr(c, x, y - 6, 1.6 * T, 3.8 * T + 6, 8); c.fill();
        c.fillStyle = '#E5484D'; rr(c, x, y - 12, 1.6 * T, 3.8 * T, 8); c.fill();
        c.fillStyle = '#D9DEE4'; for (let i = 0; i < 6; i++) c.fillRect(x + 10, y + 30 + i * 18, 1.6 * T - 20, 4);
        c.fillStyle = 'rgba(150,200,235,0.9)'; rr(c, x + 8, y - 6, 1.6 * T - 16, 18, 4); c.fill();
        break;
      }
      case 'bus': {
        ellipseShadow(c, x + 3.5 * T, y + 2.1 * T + 2, 3.6 * T, 10, 0.25);
        c.fillStyle = '#C77D16'; rr(c, x, y - 8, 7 * T, 2.1 * T + 8, 10); c.fill();
        c.fillStyle = '#FFB020'; rr(c, x, y - 16, 7 * T, 2.1 * T, 10); c.fill();
        c.fillStyle = 'rgba(150,200,235,0.9)';
        for (let i = 0; i < 7; i++) { rr(c, x + 14 + i * 36, y - 10, 26, 14, 3); c.fill(); }
        c.fillStyle = 'rgba(0,0,0,0.25)'; c.save(); c.translate(x + 3.5 * T, y + 0.8 * T); c.rotate(0.06); c.fillRect(-30, -2, 60, 3); c.restore();
        break;
      }
      case 'busstop': {
        ellipseShadow(c, x + 1.5 * T, y + 0.9 * T, 1.6 * T, 7, 0.2);
        c.fillStyle = 'rgba(170,210,235,0.55)'; c.fillRect(x, y - 30, 3 * T, 30 + 0.9 * T - 10);
        c.fillStyle = '#2C3E50'; rr(c, x - 4, y - 36, 3 * T + 8, 10, 3); c.fill();
        c.fillStyle = '#FFFFFF'; c.font = '700 10px ' + FONT; c.textAlign = 'center'; c.fillText('BUS STOP', x + 1.5 * T, y - 28.5);
        c.fillStyle = '#7B4F2C'; c.fillRect(x + 10, y + 0.9 * T - 16, 3 * T - 20, 6);
        break;
      }
      case 'tree': tree(c, x, y, p.x * 3 + p.y); break;
      case 'bin': ellipseShadow(c, x, y + 4, 10, 4); c.fillStyle = '#3A7D44'; rr(c, x - 9, y - 18, 18, 22, 4); c.fill(); c.fillStyle = '#2F6237'; rr(c, x - 11, y - 22, 22, 6, 3); c.fill(); break;
      case 'bench': ellipseShadow(c, x, y + 6, 28, 5); c.fillStyle = '#8B5A2B'; rr(c, x - 28, y - 10, 56, 8, 3); c.fill(); rr(c, x - 28, y - 22, 56, 7, 3); c.fill(); c.fillStyle = '#4B4B4B'; c.fillRect(x - 24, y - 2, 4, 8); c.fillRect(x + 20, y - 2, 4, 8); break;
      case 'cone': ellipseShadow(c, x, y + 3, 8, 3); c.fillStyle = '#FF7A1A'; c.beginPath(); c.moveTo(x - 7, y + 2); c.lineTo(x, y - 16); c.lineTo(x + 7, y + 2); c.fill(); c.fillStyle = '#fff'; c.fillRect(x - 4, y - 7, 8, 3); break;
      case 'lamp': {
        ellipseShadow(c, x, y + 3, 6, 3);
        c.fillStyle = '#4A5160'; c.fillRect(x - 2, y - 64, 4, 66);
        c.fillStyle = '#4A5160'; rr(c, x - 9, y - 70, 18, 8, 3); c.fill();
        c.fillStyle = G.night ? '#FFE58A' : '#F5F1E0'; c.fillRect(x - 6, y - 63, 12, 3);
        break;
      }
      case 'hydrant': ellipseShadow(c, x, y + 3, 7, 3); c.fillStyle = '#E5484D'; rr(c, x - 6, y - 16, 12, 18, 4); c.fill(); c.fillRect(x - 9, y - 10, 18, 5); break;
      case 'pump': ellipseShadow(c, x, y + 8, 22, 6); c.fillStyle = '#E5E7EB'; rr(c, x - 16, y - 34, 32, 42, 5); c.fill(); c.fillStyle = '#D35400'; rr(c, x - 16, y - 34, 32, 10, 5); c.fill(); c.fillStyle = '#1C1C1E'; c.fillRect(x - 9, y - 20, 18, 9); break;
      case 'tower': {
        const bx = x + p.w * T / 2, by = (p.y + p.h) * T;
        ellipseShadow(c, bx + 10, by, 70, 14, 0.25);
        c.strokeStyle = '#8A94A3'; c.lineWidth = 5;
        c.beginPath(); c.moveTo(bx - 60, by); c.lineTo(bx - 8, by - 230); c.moveTo(bx + 60, by); c.lineTo(bx + 8, by - 230); c.stroke();
        c.lineWidth = 2.5;
        for (let i = 0; i < 8; i++) {
          const t0 = i / 8, t1 = (i + 1) / 8;
          const xl0 = bx - 60 + 52 * t0, xr0 = bx + 60 - 52 * t0, yy0 = by - 230 * t0;
          const xl1 = bx - 60 + 52 * t1, xr1 = bx + 60 - 52 * t1, yy1 = by - 230 * t1;
          c.beginPath(); c.moveTo(xl0, yy0); c.lineTo(xr1, yy1); c.moveTo(xr0, yy0); c.lineTo(xl1, yy1); c.moveTo(xl1, yy1); c.lineTo(xr1, yy1); c.stroke();
        }
        c.fillStyle = '#6B7280'; rr(c, bx - 26, by - 36, 52, 36, 4); c.fill();
        c.fillStyle = '#1C1C1E'; c.fillRect(bx - 8, by - 26, 16, 26);
        const on = G.save && G.save.towerFixed;
        if (on) {
          c.strokeStyle = '#8A94A3'; c.lineWidth = 3; c.beginPath(); c.moveTo(bx, by - 230); c.lineTo(bx, by - 262); c.stroke();
        }
        c.fillStyle = on ? (Math.sin(G.time * 4) > 0 ? '#FF3B30' : '#7A1C17') : '#555';
        c.beginPath(); c.arc(bx, by - 264, 6, 0, Math.PI * 2); c.fill();
        if (on && Math.sin(G.time * 4) > 0) { c.fillStyle = 'rgba(255,59,48,0.25)'; c.beginPath(); c.arc(bx, by - 264, 18, 0, Math.PI * 2); c.fill(); }
        break;
      }
    }
  }
  function propBottom(p) { const b = LC.World.propBox(p); return b ? b.y + b.h : p.y * T; }

  // ---------- the safehouse ----------
  function drawBaseStatic(c, list) {
    const B = D.BASE;
    // workbench
    list.push({ y: (B.bench.y + B.bench.h) * T, f: function () {
      const x = B.bench.x * T, y = B.bench.y * T, w = B.bench.w * T, h = B.bench.h * T;
      ellipseShadow(c, x + w / 2, y + h + 2, w / 2, 6);
      c.fillStyle = '#6D4C2F'; c.fillRect(x + 4, y + 6, 6, h); c.fillRect(x + w - 10, y + 6, 6, h);
      c.fillStyle = '#A0703F'; rr(c, x, y - 8, w, h, 4); c.fill();
      c.fillStyle = '#7B8794'; c.fillRect(x + 14, y - 6, 22, 5); c.fillStyle = '#E5484D'; c.fillRect(x + 50, y - 10, 16, 8);
      c.strokeStyle = '#4A5160'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 76, y - 2); c.lineTo(x + 88, y - 12); c.stroke();
    } });
    // bell
    list.push({ y: B.bell.y * T + 4, f: function () {
      const x = B.bell.x * T, y = B.bell.y * T;
      ellipseShadow(c, x, y + 3, 10, 4);
      c.fillStyle = '#5A4632'; c.fillRect(x - 3, y - 50, 6, 52); c.fillRect(x - 3, y - 52, 22, 5);
      c.fillStyle = '#F2C94C'; c.beginPath(); c.moveTo(x + 8, y - 30); c.quadraticCurveTo(x + 8, y - 46, x + 16, y - 46); c.quadraticCurveTo(x + 24, y - 46, x + 24, y - 30); c.closePath(); c.fill();
    } });
    // radio desk
    list.push({ y: (B.radio.y + 0.35) * T, f: function () {
      const x = B.radio.x * T, y = B.radio.y * T;
      ellipseShadow(c, x, y + 14, 26, 6);
      c.fillStyle = '#8B6B4A'; rr(c, x - 24, y - 12, 48, 22, 4); c.fill();
      c.fillStyle = '#2C3E50'; rr(c, x - 12, y - 24, 24, 16, 3); c.fill();
      c.fillStyle = '#34C759'; c.fillRect(x - 8, y - 20, 8, 4);
      c.strokeStyle = '#2C3E50'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 8, y - 24); c.lineTo(x + 14, y - 38); c.stroke();
      c.fillStyle = '#FFFFFF'; rr(c, x - 20, y - 8, 10, 12, 1); c.fill();
    } });
    const st = B.structures;
    if (G.save.built.beds) list.push({ y: (st.beds.y + st.beds.h) * T, f: function () {
      for (let i = 0; i < 3; i++) {
        const x = (st.beds.x + 0.1 + i * 1.45) * T, y = st.beds.y * T;
        ellipseShadow(c, x + 20, y + 2 * T, 22, 5);
        c.fillStyle = '#8B5A2B'; rr(c, x, y, 40, 2 * T - 4, 5); c.fill();
        c.fillStyle = ['#5E9CEC', '#FF9F0A', '#AF52DE'][i]; rr(c, x + 3, y + 22, 34, 2 * T - 30, 4); c.fill();
        c.fillStyle = '#FFFFFF'; rr(c, x + 6, y + 5, 28, 14, 5); c.fill();
      }
    } });
    if (G.save.built.infirmary) list.push({ y: (st.infirmary.y + st.infirmary.h) * T, f: function () {
      const x = st.infirmary.x * T, y = st.infirmary.y * T, w = st.infirmary.w * T, h = st.infirmary.h * T;
      ellipseShadow(c, x + w / 2, y + h, w / 2 + 4, 8);
      c.fillStyle = '#E8ECF1'; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + w / 2, y - 10); c.lineTo(x + w, y + h); c.fill();
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(x + 8, y + h); c.lineTo(x + w / 2, y + 2); c.lineTo(x + w - 8, y + h); c.fill();
      c.fillStyle = '#FF3B30'; c.fillRect(x + w / 2 - 4, y + h * 0.45, 8, 22); c.fillRect(x + w / 2 - 11, y + h * 0.45 + 7, 22, 8);
    } });
    if (G.save.built.workshop) list.push({ y: (st.workshop.y + st.workshop.h) * T, f: function () {
      const x = st.workshop.x * T, y = st.workshop.y * T, w = st.workshop.w * T, h = st.workshop.h * T;
      ellipseShadow(c, x + w / 2, y + h, w / 2, 6);
      c.fillStyle = '#7B8794'; rr(c, x, y - 18, w, h + 18, 4); c.fill();
      c.fillStyle = '#4A5160'; rr(c, x, y - 24, w, 12, 3); c.fill();
      c.strokeStyle = '#FFD60A'; c.lineWidth = 3; c.beginPath(); c.arc(x + w / 2, y + 8, 9, 0, Math.PI * 2); c.stroke();
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + G.time; c.beginPath(); c.moveTo(x + w / 2 + Math.cos(a) * 9, y + 8 + Math.sin(a) * 9); c.lineTo(x + w / 2 + Math.cos(a) * 13, y + 8 + Math.sin(a) * 13); c.stroke(); }
    } });
    if (G.save.built.garden) list.push({ y: (st.garden.y + st.garden.h) * T, f: function () {
      const x = st.garden.x * T, y = st.garden.y * T, w = st.garden.w * T, h = st.garden.h * T;
      c.fillStyle = '#7A5230'; rr(c, x, y, w, h, 6); c.fill();
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
        c.fillStyle = '#4CAF50'; c.beginPath(); c.arc(x + 14 + k * (w - 28) / 3, y + 14 + r * (h - 28) / 3, 7 + Math.sin(G.time * 2 + r + k) * 0.6, 0, Math.PI * 2); c.fill();
      }
      if (G.save.taken.g !== G.save.day) { c.fillStyle = '#FF3B30'; [[0.3, 0.2], [0.7, 0.5], [0.4, 0.8]].forEach(function (q) { c.beginPath(); c.arc(x + w * q[0], y + h * q[1], 4, 0, Math.PI * 2); c.fill(); }); }
    } });
    if (G.save.built.watchtower) list.push({ y: (st.watchtower.y + st.watchtower.h) * T, f: function () {
      const x = st.watchtower.x * T, y = st.watchtower.y * T, w = st.watchtower.w * T, h = st.watchtower.h * T;
      ellipseShadow(c, x + w / 2 + 10, y + h, w / 2 + 10, 8);
      c.strokeStyle = '#7B4F2C'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(x + 4, y + h); c.lineTo(x + 10, y - 50); c.moveTo(x + w - 4, y + h); c.lineTo(x + w - 10, y - 50); c.moveTo(x + 6, y + 10); c.lineTo(x + w - 6, y - 30); c.stroke();
      c.fillStyle = '#A0703F'; rr(c, x - 6, y - 64, w + 12, 18, 3); c.fill();
      R.person(c, x + w / 2, y - 60, { skin: '#8D5524', hair: '#111', shirt: '#30B0C7', pants: '#4A3B2A', cap: '#FF3B30', dx: 0, dy: 1, scale: 0.7, seed: 2 });
      c.fillStyle = '#8B5A2B'; c.fillRect(x - 6, y - 52, w + 12, 8);
    } });
  }

  function drawBarricades(c, list) {
    if (!G.save.built.barricades) return;
    const metal = G.save.built.walls;
    LC.Base.barricades.forEach(function (b) {
      list.push({ y: b.y + b.h, f: function () {
        const horiz = b.w > b.h;
        const broken = b.hp <= 0;
        const frac = b.hp / b.max;
        c.save();
        if (broken) {
          c.fillStyle = '#8B5A2B';
          for (let i = 0; i < 4; i++) { c.save(); c.translate(b.x + (horiz ? 12 + i * b.w / 4 : 4), b.y + (horiz ? 4 : 12 + i * b.h / 4)); c.rotate(i * 0.9); c.fillRect(-10, -2, 20, 4); c.restore(); }
        } else if (horiz) {
          ellipseShadow(c, b.x + b.w / 2, b.y + b.h + 3, b.w / 2, 4, 0.2);
          c.fillStyle = metal ? '#8E9AAF' : '#B7793E';
          rr(c, b.x, b.y - 22, b.w, 12, 3); c.fill(); rr(c, b.x, b.y - 6, b.w, 12, 3); c.fill();
          c.fillStyle = metal ? '#6B7789' : '#8B5A2B';
          c.fillRect(b.x + 8, b.y - 28, 6, 36); c.fillRect(b.x + b.w - 14, b.y - 28, 6, 36);
          if (metal) { c.fillStyle = '#C9D1DB'; for (let i = 10; i < b.w - 6; i += 16) { c.beginPath(); c.arc(b.x + i, b.y - 16, 1.6, 0, Math.PI * 2); c.fill(); } }
        } else {
          ellipseShadow(c, b.x + b.w / 2 + 4, b.y + b.h, 8, 4, 0.2);
          c.fillStyle = metal ? '#8E9AAF' : '#B7793E';
          rr(c, b.x - 6, b.y - 18, 14, b.h + 18, 3); c.fill();
          c.fillStyle = metal ? '#6B7789' : '#8B5A2B';
          for (let i = 0; i < 3; i++) c.fillRect(b.x - 8, b.y - 10 + i * b.h / 3, 18, 5);
        }
        if (!broken && frac < 1 && G.night) {
          c.fillStyle = 'rgba(0,0,0,0.35)'; rr(c, b.x + b.w / 2 - 16, b.y - 40, 32, 5, 2); c.fill();
          c.fillStyle = frac > 0.5 ? '#34C759' : frac > 0.25 ? '#FF9500' : '#FF3B30'; rr(c, b.x + b.w / 2 - 16, b.y - 40, 32 * frac, 5, 2); c.fill();
        }
        c.restore();
      } });
    });
  }

  function drawGate(c, g) {
    const x = g.x * T, y = g.y * T, w = g.w * T, h = g.h * T;
    const horiz = w > h;
    const ready = LC.Missions.chapter() >= g.chapter;
    ellipseShadow(c, x + w / 2, y + h + 4, w / 2 + 6, 6, 0.25);
    c.fillStyle = '#C9C3B6';
    if (horiz) { rr(c, x - 6, y - 16, 22, 24, 3); c.fill(); rr(c, x + w - 16, y - 16, 22, 24, 3); c.fill(); }
    else { rr(c, x - 4, y - 10, w + 8, 20, 3); c.fill(); rr(c, x - 4, y + h - 18, w + 8, 20, 3); c.fill(); }
    // chain-link gate
    c.strokeStyle = '#5F6B78'; c.lineWidth = 3;
    if (horiz) {
      c.strokeRect(x + 16, y - 22, w - 32, 26);
      c.lineWidth = 1; c.strokeStyle = '#8A94A3';
      for (let i = x + 16; i < x + w - 16; i += 8) { c.beginPath(); c.moveTo(i, y - 22); c.lineTo(i + 8, y + 4); c.moveTo(i + 8, y - 22); c.lineTo(i, y + 4); c.stroke(); }
    } else {
      c.strokeRect(x + 4, y + 10, w - 8, h - 28);
      c.lineWidth = 1; c.strokeStyle = '#8A94A3';
      for (let i = y + 10; i < y + h - 18; i += 8) { c.beginPath(); c.moveTo(x + 4, i); c.lineTo(x + w - 4, i + 8); c.moveTo(x + w - 4, i); c.lineTo(x + 4, i + 8); c.stroke(); }
    }
    // yellow and black stripes
    const sx = horiz ? x + 16 : x - 6, sy = horiz ? y - 4 : y + h / 2 - 6, sw = horiz ? w - 32 : w + 12, sh = 10;
    c.save(); rr(c, sx, sy, sw, sh, 2); c.clip();
    c.fillStyle = '#FFD60A'; c.fillRect(sx, sy, sw, sh);
    c.fillStyle = '#1C1C1E'; for (let i = -20; i < sw + 20; i += 16) { c.beginPath(); c.moveTo(sx + i, sy + sh); c.lineTo(sx + i + 8, sy + sh); c.lineTo(sx + i + 16, sy); c.lineTo(sx + i + 8, sy); c.fill(); }
    c.restore();
    // padlock
    const lx = x + w / 2, ly = horiz ? y - 26 : y + h / 2 - 20;
    c.fillStyle = ready ? '#FF9500' : '#FF3B30'; rr(c, lx - 10, ly, 20, 16, 4); c.fill();
    c.strokeStyle = ready ? '#FF9500' : '#FF3B30'; c.lineWidth = 3; c.beginPath(); c.arc(lx, ly, 6, Math.PI, 0); c.stroke();
    c.fillStyle = '#fff'; c.fillRect(lx - 1.5, ly + 5, 3, 6);
  }

  function drawCrate(c, cr, near) {
    const x = cr.x * T, y = cr.y * T;
    const open = LC.crateOpen(cr);
    ellipseShadow(c, x, y + 3, 18, 6);
    c.fillStyle = '#9C6B3C'; rr(c, x - 16, y - 22, 32, 24, 3); c.fill();
    c.strokeStyle = '#6D4C2F'; c.lineWidth = 2; c.strokeRect(x - 16, y - 22, 32, 24);
    c.beginPath(); c.moveTo(x - 16, y - 22); c.lineTo(x + 16, y + 2); c.stroke();
    if (open) {
      c.fillStyle = '#6D4C2F'; c.fillRect(x - 16, y - 30, 32, 6);
    } else {
      c.fillStyle = '#B7854F'; rr(c, x - 18, y - 28, 36, 8, 2); c.fill();
      const pulse = 0.5 + Math.sin(G.time * 4) * 0.5;
      c.fillStyle = '#007AFF'; rr(c, x - 7, y - 20, 14, 11, 3); c.fill();
      c.strokeStyle = '#007AFF'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y - 20, 4.5, Math.PI, 0); c.stroke();
      c.strokeStyle = 'rgba(0,122,255,' + (0.25 + pulse * 0.35) + ')'; c.lineWidth = 2;
      rr(c, x - 22, y - 34, 44, 40, 6); c.stroke();
      if (near) { c.fillStyle = 'rgba(0,122,255,0.12)'; rr(c, x - 22, y - 34, 44, 40, 6); c.fill(); }
    }
  }

  function drawPickup(c, it) {
    const x = it.x, y = it.y + Math.sin(G.time * 3 + it.bob) * 3 - 10;
    const def = D.ITEMS[it.item];
    ellipseShadow(c, it.x, it.y + 2, 11, 4, 0.22);
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(x, y, 14, 0, Math.PI * 2); c.fill();
    c.fillStyle = def.color; c.beginPath(); c.arc(x, y, 11.5, 0, Math.PI * 2); c.fill();
    c.save(); c.translate(x - 8.5, y - 8.5); c.scale(17 / 24, 17 / 24);
    c.strokeStyle = '#FFFFFF'; c.lineWidth = 2.4; c.lineCap = 'round'; c.lineJoin = 'round';
    LC.iconPaths(def.icon).forEach(function (pth) { c.stroke(pth); });
    c.restore();
  }

  function label(c, x, y, text, bg, fg) {
    c.font = '600 12px ' + FONT;
    const w = c.measureText(text).width + 14;
    c.fillStyle = bg || 'rgba(255,255,255,0.92)'; rr(c, x - w / 2, y - 10, w, 20, 10); c.fill();
    c.fillStyle = fg || '#1C1C1E'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + 0.5);
  }

  // ---------- one frame ----------
  R.draw = function () {
    const c = R.ctx, p = G.player;
    if (!p) return;
    const z = R.zoom, dpr = R.dpr;
    const vw = R.vw / z, vh = R.vh / z;
    // camera follows the player smoothly
    const tx = LC.clamp(p.x - vw / 2, 0, Math.max(0, D.W * T - vw));
    const ty = LC.clamp(p.y - 20 - vh / 2, -40, Math.max(0, D.H * T - vh));
    R.cam.x += (tx - R.cam.x) * 0.18; R.cam.y += (ty - R.cam.y) * 0.18;
    if (Math.abs(tx - R.cam.x) > 400 || Math.abs(ty - R.cam.y) > 400) { R.cam.x = tx; R.cam.y = ty; }
    const sx = (Math.random() - 0.5) * G.shake, sy = (Math.random() - 0.5) * G.shake;
    const cx = R.cam.x + sx, cy = R.cam.y + sy;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#6E9E4F'; c.fillRect(0, 0, R.canvas.width, R.canvas.height);
    c.setTransform(dpr * z, 0, 0, dpr * z, -cx * dpr * z, -cy * dpr * z);
    // ground
    const gx = Math.max(0, Math.floor(cx)), gy = Math.max(0, Math.floor(cy));
    const gw = Math.min(R.ground.width - gx, Math.ceil(vw) + 2), gh = Math.min(R.ground.height - gy, Math.ceil(vh) + 2);
    if (gw > 0 && gh > 0) c.drawImage(R.ground, gx, gy, gw, gh, gx, gy, gw, gh);
    const view = { x0: cx - 120, y0: cy - 120, x1: cx + vw + 120, y1: cy + vh + 320 };
    function inView(x, y) { return x > view.x0 && x < view.x1 && y > view.y0 && y < view.y1; }

    // objective ring on the ground
    const mk = LC.Missions.markerVisible() ? LC.Missions.markerPos() : null;
    if (mk) {
      const r = 26 + Math.sin(G.time * 4) * 4;
      c.strokeStyle = 'rgba(0,122,255,0.55)'; c.lineWidth = 4;
      c.beginPath(); c.ellipse(mk.x, mk.y, r, r * 0.45, 0, 0, Math.PI * 2); c.stroke();
    }
    // pickups (flat on the ground)
    G.pickups.forEach(function (it) { if (inView(it.x, it.y)) drawPickup(c, it); });

    const near = LC.UI.nearAction;
    const list = [];
    D.BUILDINGS.forEach(function (b) {
      const bx = b.x * T, by = b.y * T, bw = b.w * T, bh = b.h * T;
      if (bx + bw < view.x0 || bx > view.x1 || by + bh < view.y0 - 40 || by - WALL > view.y1) return;
      list.push({ y: by + bh, f: function () {
        c.fillStyle = 'rgba(20,30,20,0.2)'; c.fillRect(bx + 8, by + bh - 4, bw, 10);
        c.drawImage(buildingSprite(b), bx, by - WALL);
        // door glow if the door is the current target
        if (LC.Missions.markerVisible() && mk && mk.x === b.door.x && mk.y === b.door.y) {
          c.strokeStyle = 'rgba(0,122,255,0.8)'; c.lineWidth = 3; rr(c, b.door.x - 18, (b.side === 'b' ? by + bh - WALL + 4 : by - WALL - 6), 36, b.side === 'b' ? WALL : 16, 5); c.stroke();
        }
      } });
    });
    D.PROPS.forEach(function (pr) { if (pr.t !== 'pond' && inView(pr.x * T, pr.y * T)) list.push({ y: propBottom(pr), f: function () { drawProp(c, pr); } }); });
    D.CRATES.forEach(function (cr) { if (inView(cr.x * T, cr.y * T)) list.push({ y: cr.y * T + 2, f: function () { drawCrate(c, cr, near && near.label === 'Open supply crate' && Math.hypot(cr.x * T - p.x, cr.y * T - p.y) < 50); } }); });
    D.GATES.forEach(function (g) { if (!G.save.gates[g.id] && inView(g.x * T, g.y * T)) list.push({ y: (g.y + g.h) * T, f: function () { drawGate(c, g); } }); });
    if (inView(54 * T, 54 * T)) { drawBaseStatic(c, list); drawBarricades(c, list); }
    Object.keys(G.npcs).forEach(function (id) {
      const n = G.npcs[id], d = n.def;
      if (!inView(n.x, n.y)) return;
      list.push({ y: n.y, f: function () {
        R.person(c, n.x, n.y, { skin: d.skin, hair: d.hair, hairStyle: d.hairStyle, shirt: d.shirt, pants: d.pants, cap: d.cap, backpack: d.backpack, dx: n.dx, dy: n.dy, walkT: n.walkT, moving: n.moving, seed: id.length });
        if (d.role === 'Doctor') { c.fillStyle = '#5AA9E6'; c.beginPath(); c.arc(n.x, n.y - 22, 2.5, 0, Math.PI * 2); c.fill(); }
      } });
    });
    G.zombies.forEach(function (zb) {
      if (!inView(zb.x, zb.y)) return;
      list.push({ y: zb.y, f: function () {
        const appear = Math.min(1, zb.spawnT / 0.5);
        c.save(); c.globalAlpha = appear;
        R.person(c, zb.x, zb.y, { zombie: true, torn: true, skin: zb.skin, hair: '#3E4A3D', hairStyle: zb.type === 'brute' ? 'none' : 'short', shirt: zb.shirt, pants: zb.pants, dx: (G.player.x - zb.x), dy: (G.player.y - zb.y) * 0.6, walkT: zb.wob, moving: true, scale: zb.type === 'brute' ? 1.45 : zb.type === 'runner' ? 0.92 : 1, tilt: Math.sin(zb.wob * 0.5) * 0.08, flash: zb.hurtT > 0, lunge: zb.lunge > 0, seed: zb.wob });
        c.restore();
        if (zb.hp < zb.maxHp) {
          const w = zb.type === 'brute' ? 44 : 30, yy = zb.y - (zb.type === 'brute' ? 80 : 58);
          c.fillStyle = 'rgba(0,0,0,0.3)'; rr(c, zb.x - w / 2, yy, w, 5, 2); c.fill();
          c.fillStyle = '#FF3B30'; rr(c, zb.x - w / 2, yy, w * Math.max(0, zb.hp / zb.maxHp), 5, 2); c.fill();
        }
        if (zb.quest && !G.night) { c.fillStyle = '#FF9500'; c.beginPath(); c.moveTo(zb.x - 5, zb.y - (zb.type === 'brute' ? 92 : 68)); c.lineTo(zb.x + 5, zb.y - (zb.type === 'brute' ? 92 : 68)); c.lineTo(zb.x, zb.y - (zb.type === 'brute' ? 85 : 61)); c.fill(); }
      } });
    });
    list.push({ y: p.y, f: function () {
      if (p.hurtT > 0 && Math.floor(p.hurtT * 20) % 2 === 0) c.globalAlpha = 0.55;
      R.person(c, p.x, p.y, { skin: '#E8B98D', hair: '#5B3A29', hairStyle: 'short', shirt: '#007AFF', pants: '#2C3E50', backpack: '#34C759', dx: p.dx, dy: p.dy, walkT: p.walkT, moving: p.moving, seed: 1 });
      c.globalAlpha = 1;
      drawWeapon(c, p);
    } });
    list.sort(function (a, b) { return a.y - b.y; });
    list.forEach(function (d) { d.f(); });

    // names and mission bubbles above people
    const o = LC.Missions.obj();
    Object.keys(G.npcs).forEach(function (id) {
      const n = G.npcs[id];
      if (!inView(n.x, n.y)) return;
      label(c, n.x, n.y - 64, n.def.name);
      if (o && (o.t === 'talk' || o.t === 'deliver') && o.npc === id) {
        const by = n.y - 92 + Math.sin(G.time * 4) * 3;
        c.fillStyle = '#FF9500'; c.beginPath(); c.arc(n.x, by, 11, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff'; c.fillRect(n.x - 1.5, by - 6, 3, 8); c.fillRect(n.x - 1.5, by + 4, 3, 3);
      }
    });
    // street signs
    D.SIGNS.forEach(function (s) { if (inView(s.x * T, s.y * T)) label(c, s.x * T, s.y * T, s.text, '#1E7B34', '#FFFFFF'); });

    // effects
    G.effects.forEach(function (e) {
      const k = e.t / e.life;
      if (e.kind === 'ring') { c.strokeStyle = 'rgba(0,122,255,' + (1 - k) + ')'; c.lineWidth = 8 * (1 - k) + 2; c.beginPath(); c.ellipse(e.x, e.y - 10, 20 + 100 * k, (20 + 100 * k) * 0.55, 0, 0, Math.PI * 2); c.stroke(); }
      if (e.kind === 'brick') { const bx = e.x + (e.tx - e.x) * k, by = e.y + (e.ty - e.y) * k - Math.sin(k * Math.PI) * 50; c.fillStyle = '#B5523B'; c.fillRect(bx - 5, by - 3, 10, 6); }
    });
    G.particles.forEach(function (q) {
      const k = q.t / q.life;
      if (q.kind === 'star') {
        c.fillStyle = q.color; c.save(); c.translate(q.x, q.y); c.rotate(k * 4);
        c.beginPath(); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; c.lineTo(Math.cos(a) * q.r, Math.sin(a) * q.r); c.lineTo(Math.cos(a + 0.6) * q.r * 0.45, Math.sin(a + 0.6) * q.r * 0.45); } c.fill(); c.restore();
      } else {
        c.fillStyle = q.color + (0.8 * (1 - k)) + ')';
        c.beginPath(); c.arc(q.x, q.y, q.r * (0.6 + k), 0, Math.PI * 2); c.fill();
      }
    });
    // locked parts of the city
    D.DISTRICTS.forEach(function (d) {
      if (LC.World.districtOpen(d.id)) return;
      const x = d.x * T, y = d.y * T, w = (d.w + 1) * T, h = (d.h + 1) * T;
      if (x > view.x1 || x + w < view.x0 || y > view.y1 || y + h < view.y0) return;
      c.fillStyle = 'rgba(28,32,48,0.5)'; c.fillRect(x, y, w, h);
      const lx = LC.clamp(p.x, x + 140, x + w - 140), ly = LC.clamp(p.y, y + 60, y + h - 60);
      label(c, lx, ly, d.name + ' · Locked', 'rgba(28,28,30,0.85)', '#FFFFFF');
    });
    // floating text
    G.floaters.forEach(function (f) {
      const a = 1 - Math.max(0, (f.t - f.life + 0.4) / 0.4);
      c.globalAlpha = a;
      c.font = '800 15px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,0.95)'; c.strokeText(f.text, f.x, f.y);
      c.fillStyle = f.color; c.fillText(f.text, f.x, f.y);
      c.globalAlpha = 1;
    });
    // marker above the target
    if (mk && inView(mk.x, mk.y)) {
      const by = mk.y - 70 + Math.sin(G.time * 4) * 5;
      c.fillStyle = '#007AFF'; c.beginPath(); c.moveTo(mk.x, by + 14); c.lineTo(mk.x - 11, by - 2); c.lineTo(mk.x + 11, by - 2); c.closePath(); c.fill();
      c.beginPath(); c.arc(mk.x, by - 6, 11, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(mk.x, by - 6, 4, 0, Math.PI * 2); c.fill();
    }

    // light: evening colour, darkness at night
    c.setTransform(1, 0, 0, 1, 0, 0);
    const ch = LC.Missions.chapter();
    const tint = { 1: 'rgba(255,150,60,0.10)', 2: 'rgba(255,190,120,0.06)', 3: 'rgba(120,170,255,0.05)', 4: 'rgba(160,220,255,0.06)', 5: 'rgba(255,220,160,0.06)' }[ch];
    if (tint) { c.fillStyle = tint; c.fillRect(0, 0, R.canvas.width, R.canvas.height); }
    if (G.night) R.drawNight(c, cx, cy);
    // arrow at the edge of the screen pointing to the goal
    if (mk) {
      const scx = (mk.x - cx) * z, scy = (mk.y - cy) * z;
      if (scx < 30 || scy < 90 || scx > R.vw - 30 || scy > R.vh - 30) {
        const pxs = (p.x - cx) * z, pys = (p.y - cy) * z;
        const ang = Math.atan2(scy - pys, scx - pxs);
        const ax = LC.clamp(pxs + Math.cos(ang) * 1000, 34, R.vw - 34), ay = LC.clamp(pys + Math.sin(ang) * 1000, 150, R.vh - 140);
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.save(); c.translate(ax, ay); c.rotate(ang);
        c.fillStyle = 'rgba(0,122,255,0.95)'; c.beginPath(); c.moveTo(16, 0); c.lineTo(-10, -12); c.lineTo(-4, 0); c.lineTo(-10, 12); c.closePath(); c.fill();
        c.restore();
        const dist = Math.round(Math.hypot(mk.x - p.x, mk.y - p.y) / T);
        c.font = '700 11px ' + FONT; c.textAlign = 'center'; c.fillStyle = '#FFFFFF';
        c.lineWidth = 3; c.strokeStyle = 'rgba(0,60,140,0.8)';
        c.strokeText(dist + ' m', ax - Math.cos(ang) * 22, ay - Math.sin(ang) * 22); c.fillText(dist + ' m', ax - Math.cos(ang) * 22, ay - Math.sin(ang) * 22);
      }
    }
  };

  let nightCv = null;
  R.drawNight = function (c, cx, cy) {
    if (!nightCv) nightCv = document.createElement('canvas');
    if (nightCv.width !== R.canvas.width || nightCv.height !== R.canvas.height) { nightCv.width = R.canvas.width; nightCv.height = R.canvas.height; }
    const n = nightCv.getContext('2d');
    const k = R.zoom * R.dpr;
    n.globalCompositeOperation = 'source-over';
    n.clearRect(0, 0, nightCv.width, nightCv.height);
    n.fillStyle = 'rgba(12,18,45,0.72)';
    n.fillRect(0, 0, nightCv.width, nightCv.height);
    n.globalCompositeOperation = 'destination-out';
    function light(x, y, r, a) {
      const sx = (x - cx) * k, sy = (y - cy) * k, rr2 = r * k;
      const g = n.createRadialGradient(sx, sy, 0, sx, sy, rr2);
      g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
      n.fillStyle = g; n.beginPath(); n.arc(sx, sy, rr2, 0, Math.PI * 2); n.fill();
    }
    light(G.player.x, G.player.y - 20, 230, 0.95);
    light(D.BASE.door.x, D.BASE.door.y, 260, 0.85);
    light(D.BASE.bell.x * T, D.BASE.bell.y * T, 160, 0.7);
    D.PROPS.forEach(function (p) { if (p.t === 'lamp') light(p.x * T, p.y * T, 150, 0.6); });
    c.drawImage(nightCv, 0, 0);
  };

  // ---------- the city map (for the map screen) ----------
  R.drawMap = function (cv) {
    const c = cv.getContext('2d');
    const s = Math.min(cv.width / (D.W * T), cv.height / (D.H * T));
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(s, 0, 0, s, 0, 0);
    c.drawImage(R.ground, 0, 0);
    D.BUILDINGS.forEach(function (b) {
      c.fillStyle = b.roof; rr(c, b.x * T, b.y * T, b.w * T, b.h * T, 20); c.fill();
    });
    const bz = D.BASE.zone;
    c.strokeStyle = '#007AFF'; c.lineWidth = 16; c.strokeRect(bz.x * T, bz.y * T, bz.w * T, bz.h * T);
    D.DISTRICTS.forEach(function (d) {
      if (!LC.World.districtOpen(d.id)) { c.fillStyle = 'rgba(28,32,48,0.62)'; c.fillRect(d.x * T, d.y * T, (d.w + 1) * T, (d.h + 1) * T); }
    });
    D.GATES.forEach(function (g) {
      c.fillStyle = G.save.gates[g.id] ? '#34C759' : '#FF3B30';
      c.fillRect(g.x * T - 20, g.y * T - 20, g.w * T + 40, g.h * T + 40);
    });
    // labels in screen pixels
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    D.BUILDINGS.forEach(function (b) {
      if (!LC.World.districtOpen(b.district)) return;
      c.font = '600 ' + Math.max(9, Math.round(11 * cv.width / 900)) + 'px ' + FONT;
      const x = (b.x + b.w / 2) * T * s, y = (b.y + b.h / 2) * T * s;
      const w = c.measureText(b.name).width + 8;
      c.fillStyle = 'rgba(255,255,255,0.85)'; rr(c, x - w / 2, y - 8, w, 16, 5); c.fill();
      c.fillStyle = '#1C1C1E'; c.fillText(b.name, x, y);
    });
    D.DISTRICTS.forEach(function (d) {
      c.font = '700 ' + Math.max(10, Math.round(13 * cv.width / 900)) + 'px ' + FONT;
      const x = (d.x + d.w / 2) * T * s, y = (d.y + 1.6) * T * s;
      c.fillStyle = LC.World.districtOpen(d.id) ? '#1C1C1E' : '#FFFFFF';
      c.fillText(d.name + (LC.World.districtOpen(d.id) ? '' : ' (locked)'), x, y);
    });
    Object.keys(G.npcs).forEach(function (id) {
      const n = G.npcs[id];
      c.fillStyle = n.def.shirt === '#FFFFFF' ? '#5AA9E6' : n.def.shirt; c.strokeStyle = '#fff'; c.lineWidth = 2;
      c.beginPath(); c.arc(n.x * s, n.y * s, 5, 0, Math.PI * 2); c.fill(); c.stroke();
    });
    if (LC.Missions.markerVisible()) {
      const mk = LC.Missions.markerPos();
      if (mk) { c.fillStyle = '#FF9500'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(mk.x * s, mk.y * s, 8, 0, Math.PI * 2); c.fill(); c.stroke(); }
    }
    const p = G.player;
    c.fillStyle = '#007AFF'; c.strokeStyle = '#fff'; c.lineWidth = 3;
    c.beginPath(); c.arc(p.x * s, p.y * s, 7, 0, Math.PI * 2); c.fill(); c.stroke();
  };
})(window.LC);
