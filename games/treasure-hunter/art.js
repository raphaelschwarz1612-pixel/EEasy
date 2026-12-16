// Treasure Hunter: all graphics are drawn in code (no image files), so the game loads instantly.

window.THArt = (function () {
  const THEMES = {
    jungle: { sky: ['#6EC6F0', '#BFE9F5', '#E8F6DA'], stone: '#8E8B7A', stoneDark: '#6C6A5C', stoneLight: '#B3B09E', cap: '#5DBB3F', capDark: '#3F8F2A', ledge: '#8A5A33', fog: 'rgba(232,246,218,0.0)' },
    temple: { sky: ['#2E241F', '#4A3A2E', '#5E4A37'], stone: '#A88B63', stoneDark: '#7D6546', stoneLight: '#C9AE84', cap: '#7E9B3D', capDark: '#5A7428', ledge: '#7A4E2D', indoor: true },
    cave: { sky: ['#0E141B', '#18232D', '#1F2D38'], stone: '#5A6672', stoneDark: '#3E4852', stoneLight: '#7C8996', cap: '#4E8C8A', capDark: '#35625F', ledge: '#6B4A30', indoor: true },
    traps: { sky: ['#2A1714', '#46261E', '#5C3426'], stone: '#A06E4F', stoneDark: '#774E36', stoneLight: '#C48E6A', cap: '#C9A15A', capDark: '#9A7638', ledge: '#6E4426', indoor: true },
    treasure: { sky: ['#22190F', '#3D2D18', '#5A4220'], stone: '#B8955C', stoneDark: '#8A6D3E', stoneLight: '#DDBB7C', cap: '#E7C15A', capDark: '#B8902E', ledge: '#8A5A33', indoor: true }
  };

  function rnd(seed) { // deterministic noise
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function mk(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    return c;
  }

  // ---------- tile sprites (cached per size) ----------
  function makeTiles(theme, px) {
    const T = THEMES[theme];
    const out = { stone: [], px: px };
    for (let v = 0; v < 4; v++) {
      const c = mk(px, px), g = c.getContext('2d');
      g.fillStyle = T.stone; g.fillRect(0, 0, px, px);
      // bricks
      const rows = 2, bh = px / rows;
      for (let r = 0; r < rows; r++) {
        const off = ((r + v) % 2) * px * 0.5;
        for (let b = -1; b < 2; b++) {
          const bx = off + b * px * 0.5 * 2 / 1, bw = px;
          const shade = rnd(v * 17 + r * 5 + b) * 0.16 - 0.08;
          g.fillStyle = shade > 0 ? 'rgba(255,255,255,' + shade + ')' : 'rgba(0,0,0,' + (-shade) + ')';
          g.fillRect(bx + 1, r * bh + 1, bw - 2, bh - 2);
        }
        g.fillStyle = T.stoneDark;
        g.fillRect(0, r * bh + bh - Math.max(1, px * 0.04), px, Math.max(1, px * 0.04));
        g.fillRect(off % px, r * bh, Math.max(1, px * 0.04), bh);
      }
      // highlight + specks
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 0, px, Math.max(1, px * 0.05));
      for (let i = 0; i < 6; i++) {
        g.fillStyle = i % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.1)';
        g.fillRect(rnd(v * 31 + i) * px, rnd(v * 7 + i * 3) * px, px * 0.06, px * 0.06);
      }
      if (v === 3) { // crack
        g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = Math.max(1, px * 0.03);
        g.beginPath(); g.moveTo(px * 0.2, px * 0.1); g.lineTo(px * 0.4, px * 0.45); g.lineTo(px * 0.3, px * 0.8); g.stroke();
      }
      out.stone.push(c);
    }
    // grass / moss cap
    const cap = mk(px, px * 0.5), cg = cap.getContext('2d');
    cg.fillStyle = T.capDark; cg.fillRect(0, px * 0.06, px, px * 0.2);
    cg.fillStyle = T.cap; cg.fillRect(0, 0, px, px * 0.16);
    for (let i = 0; i < 7; i++) {
      const x = (i + 0.5) / 7 * px, h = px * (0.08 + rnd(i * 9) * 0.14);
      cg.beginPath(); cg.moveTo(x - px * 0.05, px * 0.02); cg.lineTo(x, -h + px * 0.02); cg.lineTo(x + px * 0.05, px * 0.02); cg.fill();
      cg.fillStyle = T.capDark; cg.fillRect(x - px * 0.04, px * 0.16 + rnd(i) * px * 0.1, px * 0.08, px * 0.12); cg.fillStyle = T.cap;
    }
    out.cap = cap;
    // secret wall variant (subtle diagonal cracks)
    const w = mk(px, px), wg = w.getContext('2d');
    wg.drawImage(out.stone[1], 0, 0);
    wg.strokeStyle = 'rgba(0,0,0,0.3)'; wg.lineWidth = Math.max(1, px * 0.035);
    wg.beginPath(); wg.moveTo(px * 0.1, px * 0.2); wg.lineTo(px * 0.45, px * 0.5); wg.lineTo(px * 0.35, px * 0.9);
    wg.moveTo(px * 0.45, px * 0.5); wg.lineTo(px * 0.85, px * 0.35); wg.stroke();
    out.secret = w;
    return out;
  }

  // ---------- parallax backgrounds ----------
  function makeBackground(theme, w, h) {
    const T = THEMES[theme];
    const layers = [];
    const W = Math.ceil(w / 512) * 512 + 512;
    if (theme === 'jungle') {
      // far mountains
      let c = mk(W, h), g = c.getContext('2d');
      g.fillStyle = '#86B9A8';
      g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= W; x += 32) g.lineTo(x, h * 0.48 + Math.sin(x / W * Math.PI * 6) * h * 0.08 + Math.sin(x / W * Math.PI * 14) * h * 0.03);
      g.lineTo(W, h); g.fill();
      // temple pyramid silhouette
      g.fillStyle = '#76A894';
      const px = W * 0.62, base = h * 0.6;
      for (let i = 0; i < 6; i++) g.fillRect(px - 140 + i * 18, base - i * 22, 280 - i * 36, 24);
      g.fillRect(px - 22, base - 150, 44, 26);
      layers.push({ c: c, f: 0.15 });
      // mid trees
      c = mk(W, h); g = c.getContext('2d');
      g.fillStyle = '#3F8F5A';
      for (let x = 0; x < W; x += 46) {
        const r = 40 + rnd(x) * 40, y = h * 0.66 - rnd(x + 3) * h * 0.08;
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
      g.fillRect(0, h * 0.68, W, h);
      g.fillStyle = '#2F7547';
      for (let x = 20; x < W; x += 140) { // palms
        const y = h * 0.62;
        g.fillRect(x, y - 120, 8, 200);
        for (let k = 0; k < 6; k++) {
          const a = -Math.PI / 2 + (k - 2.5) * 0.55;
          g.beginPath(); g.ellipse(x + 4 + Math.cos(a) * 34, y - 120 + Math.sin(a) * 14, 40, 9, a, 0, Math.PI * 2); g.fill();
        }
      }
      layers.push({ c: c, f: 0.35 });
      // near vines (top)
      c = mk(W, h); g = c.getContext('2d');
      g.strokeStyle = '#2E6B3A'; g.lineWidth = 4; g.fillStyle = '#3C8A49';
      for (let x = 30; x < W; x += 90 + rnd(x) * 120) {
        const len = h * (0.12 + rnd(x + 1) * 0.25);
        g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 14, len / 2, x, len); g.stroke();
        for (let y = 20; y < len; y += 24) { g.beginPath(); g.ellipse(x + (y % 48 ? 8 : -8), y, 9, 4, (y % 48 ? 0.5 : -0.5), 0, Math.PI * 2); g.fill(); }
      }
      layers.push({ c: c, f: 0.7 });
    } else {
      // back wall of large blocks
      let c = mk(W, h), g = c.getContext('2d');
      const bs = 64;
      for (let y = 0; y < h; y += bs / 2) {
        for (let x = ((y / (bs / 2)) % 2) * bs / 2 - bs; x < W; x += bs) {
          const s = rnd(x * 3 + y) * 0.1;
          g.fillStyle = 'rgba(0,0,0,' + (0.18 + s) + ')';
          g.fillRect(x + 2, y + 2, bs - 4, bs / 2 - 4);
        }
      }
      if (theme === 'cave') {
        g.clearRect(0, 0, W, h);
        g.fillStyle = 'rgba(0,0,0,0.35)';
        for (let x = 0; x < W; x += 60) {
          const l = 30 + rnd(x) * 120;
          g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 30, l); g.lineTo(x + 60, 0); g.fill();
          const l2 = 20 + rnd(x + 9) * 80;
          g.beginPath(); g.moveTo(x + 10, h); g.lineTo(x + 35, h - l2); g.lineTo(x + 60, h); g.fill();
        }
      }
      layers.push({ c: c, f: 0.25 });
      // pillars / carvings
      c = mk(W, h); g = c.getContext('2d');
      for (let x = 80; x < W; x += 320) {
        if (theme === 'cave') {
          g.fillStyle = 'rgba(80,200,190,0.10)';
          for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + rnd(x + k) * 200, h * (0.2 + rnd(k + x) * 0.6), 3 + rnd(k) * 4, 0, Math.PI * 2); g.fill(); }
          continue;
        }
        g.fillStyle = 'rgba(0,0,0,0.22)';
        g.fillRect(x, 0, 56, h);
        g.fillStyle = 'rgba(255,255,255,0.05)';
        g.fillRect(x + 6, 0, 8, h);
        g.fillStyle = 'rgba(0,0,0,0.18)';
        for (let y = 40; y < h; y += 120) { g.fillRect(x - 6, y, 68, 12); }
        // carved face
        g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3;
        g.strokeRect(x + 150, h * 0.3, 70, 70);
        g.beginPath(); g.arc(x + 170, h * 0.3 + 28, 6, 0, Math.PI * 2); g.arc(x + 200, h * 0.3 + 28, 6, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.moveTo(x + 168, h * 0.3 + 52); g.lineTo(x + 202, h * 0.3 + 52); g.stroke();
      }
      // hanging roots
      g.strokeStyle = theme === 'cave' ? 'rgba(60,110,100,0.35)' : 'rgba(70,90,40,0.45)'; g.lineWidth = 3;
      for (let x = 40; x < W; x += 110 + rnd(x) * 90) {
        const l = 40 + rnd(x + 2) * 140;
        g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 10, l * 0.3, x - 10, l * 0.6, x + 4, l); g.stroke();
      }
      layers.push({ c: c, f: 0.5 });
    }
    return { layers: layers, W: W, sky: T.sky };
  }

  function drawBackground(ctx, bg, camPx, camPy, w, h) {
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, bg.sky[0]); gr.addColorStop(0.55, bg.sky[1]); gr.addColorStop(1, bg.sky[2]);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    bg.layers.forEach(function (L) {
      const ox = -((camPx * L.f) % bg.W);
      const oy = -camPy * L.f * 0.15;
      ctx.drawImage(L.c, Math.floor(ox), Math.floor(oy));
      if (ox + bg.W < w) ctx.drawImage(L.c, Math.floor(ox + bg.W), Math.floor(oy));
    });
  }

  // ---------- characters ----------
  function figure(ctx, s, o) {
    // o: { phase, run, air, climb, facing, hat, shirt, pants, skin, hatBand, glasses, scarf, hurt }
    ctx.save();
    ctx.scale(o.facing < 0 ? -s : s, s);
    const sw = o.run ? Math.sin(o.phase) : 0;
    const legA = o.air ? 0.5 : o.climb ? Math.sin(o.phase) * 0.5 : sw * 0.7;
    const armA = o.air ? -1.6 : o.climb ? -2.4 + Math.sin(o.phase) * 0.5 : -sw * 0.7;
    const bob = o.run ? Math.abs(Math.cos(o.phase)) * 0.04 : Math.sin(o.t * 2) * 0.012;
    ctx.translate(0, -bob);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    function limb(x, y, a, len, w, col, foot) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, len); ctx.stroke();
      if (foot) { ctx.fillStyle = foot; ctx.beginPath(); ctx.ellipse(0.04, len + 0.02, 0.09, 0.05, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    // back arm + leg
    limb(-0.02, -0.98, armA * -1 + 0.1, 0.36, 0.11, o.skinArm || o.shirt);
    limb(-0.04, -0.55, -legA, 0.5, 0.15, o.pants, '#3B2A1A');
    // body
    ctx.fillStyle = o.shirt;
    ctx.beginPath(); ctx.roundRect(-0.17, -1.08, 0.34, 0.56, 0.1); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-0.17, -0.62, 0.34, 0.06);
    if (o.scarf) { ctx.fillStyle = o.scarf; ctx.beginPath(); ctx.roundRect(-0.15, -1.1, 0.3, 0.1, 0.05); ctx.fill(); }
    if (o.bag) { // satchel strap + bag
      ctx.strokeStyle = '#6B4423'; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.moveTo(0.12, -1.06); ctx.lineTo(-0.12, -0.62); ctx.stroke();
      ctx.fillStyle = '#8A5A33'; ctx.beginPath(); ctx.roundRect(-0.25, -0.7, 0.16, 0.16, 0.04); ctx.fill();
    }
    limb(0.04, -0.55, legA, 0.5, 0.15, o.pants, '#3B2A1A');
    // head
    ctx.fillStyle = o.skin;
    ctx.beginPath(); ctx.arc(0.02, -1.24, 0.17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1C1C1E';
    ctx.beginPath(); ctx.arc(0.1, -1.26, 0.025, 0, Math.PI * 2); ctx.fill();
    if (o.glasses) { ctx.strokeStyle = '#1C1C1E'; ctx.lineWidth = 0.025; ctx.beginPath(); ctx.arc(0.1, -1.26, 0.05, 0, Math.PI * 2); ctx.stroke(); }
    if (o.hair) { ctx.fillStyle = o.hair; ctx.beginPath(); ctx.arc(-0.05, -1.25, 0.12, Math.PI * 0.6, Math.PI * 1.4); ctx.fill(); }
    // hat
    ctx.fillStyle = o.hat;
    ctx.beginPath(); ctx.ellipse(0.02, -1.36, 0.27, 0.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.roundRect(-0.13, -1.55, 0.3, 0.2, [0.08, 0.08, 0, 0]); ctx.fill();
    ctx.fillStyle = o.hatBand; ctx.fillRect(-0.13, -1.42, 0.3, 0.05);
    // front arm
    limb(0.03, -0.98, armA, 0.36, 0.11, o.skinArm || o.shirt);
    ctx.fillStyle = o.skin; ctx.save(); ctx.translate(0.03, -0.98); ctx.rotate(armA); ctx.beginPath(); ctx.arc(0, 0.38, 0.06, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    if (o.torch) { // tiny lantern in dark levels
      ctx.save(); ctx.translate(0.03, -0.98); ctx.rotate(armA); ctx.fillStyle = '#FFCC4D'; ctx.beginPath(); ctx.arc(0, 0.46, 0.06, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  }

  function drawPlayer(ctx, s, p, t, dark) {
    figure(ctx, s, {
      phase: p.phase, run: p.onGround && Math.abs(p.vx) > 0.5, air: !p.onGround && !p.onLadder, climb: p.onLadder, facing: p.facing, t: t,
      hat: '#7A4E2D', hatBand: '#3B2A1A', shirt: '#D9B877', pants: '#4E5B3A', skin: '#EDBB92', skinArm: '#D9B877', bag: true, hair: '#4A2E1A', torch: dark
    });
  }

  function drawProfessor(ctx, s, t, facing) {
    figure(ctx, s, { phase: 0, run: false, air: false, climb: false, facing: facing, t: t,
      hat: '#E8DCC0', hatBand: '#2E7D5B', shirt: '#F5F1E6', pants: '#5B4A3A', skin: '#C98B63', skinArm: '#F5F1E6', glasses: true, scarf: '#2E7D5B', hair: '#2B1B12' });
  }

  // ---------- small helpers for objects ----------
  function glow(ctx, x, y, r, col) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  function flame(ctx, x, y, w, h, t, seed) {
    for (let i = 0; i < 3; i++) {
      const f = 1 - i * 0.28;
      const wob = Math.sin(t * 14 + seed + i) * w * 0.12;
      ctx.fillStyle = i === 0 ? '#FF6A00' : i === 1 ? '#FFB020' : '#FFF1A8';
      ctx.beginPath();
      ctx.moveTo(x - w * 0.5 * f, y);
      ctx.quadraticCurveTo(x - w * 0.55 * f, y - h * 0.5 * f, x + wob, y - h * f);
      ctx.quadraticCurveTo(x + w * 0.55 * f, y - h * 0.5 * f, x + w * 0.5 * f, y);
      ctx.fill();
    }
  }

  function artifactShape(ctx, id, s, color) {
    // centred at 0,0, size s
    ctx.save(); ctx.scale(s, s);
    ctx.fillStyle = color; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 0.05; ctx.lineJoin = 'round';
    ctx.beginPath();
    if (id === 'jade') { ctx.ellipse(0, 0, 0.32, 0.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(-0.18, -0.1, 0.12, 0.06); ctx.fillRect(0.06, -0.1, 0.12, 0.06); ctx.fillRect(-0.08, 0.15, 0.16, 0.05); }
    else if (id === 'sundisc') { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.lineTo(Math.cos(a) * 0.42, Math.sin(a) * 0.42); ctx.lineTo(Math.cos(a + 0.26) * 0.3, Math.sin(a + 0.26) * 0.3); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.arc(0, 0, 0.14, 0, Math.PI * 2); ctx.fill(); }
    else if (id === 'moon') { ctx.arc(0, 0.05, 0.32, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#5A6E8A'; ctx.beginPath(); ctx.arc(0.1, 0, 0.22, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#C9D6E8'; ctx.beginPath(); ctx.moveTo(-0.2, -0.3); ctx.lineTo(0, -0.45); ctx.lineTo(0.2, -0.3); ctx.stroke(); }
    else if (id === 'ring') { ctx.lineWidth = 0.12; ctx.strokeStyle = color; ctx.arc(0, 0.08, 0.26, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = '#8E44AD'; ctx.beginPath(); ctx.moveTo(0, -0.42); ctx.lineTo(0.14, -0.22); ctx.lineTo(0, -0.12); ctx.lineTo(-0.14, -0.22); ctx.closePath(); ctx.fill(); }
    else if (id === 'dagger') { ctx.moveTo(0, -0.48); ctx.lineTo(0.09, 0.05); ctx.lineTo(-0.09, 0.05); ctx.closePath(); ctx.fillStyle = '#E5E5EA'; ctx.fill(); ctx.stroke(); ctx.fillStyle = color; ctx.fillRect(-0.2, 0.05, 0.4, 0.07); ctx.fillRect(-0.05, 0.12, 0.1, 0.3); }
    else if (id === 'scarab') { ctx.ellipse(0, 0.04, 0.24, 0.34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -0.28); ctx.lineTo(0, 0.38); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -0.34, 0.11, 0, Math.PI * 2); ctx.fill(); }
    else if (id === 'crown') { ctx.moveTo(-0.38, 0.25); ctx.lineTo(-0.38, -0.15); ctx.lineTo(-0.2, 0.02); ctx.lineTo(0, -0.38); ctx.lineTo(0.2, 0.02); ctx.lineTo(0.38, -0.15); ctx.lineTo(0.38, 0.25); ctx.closePath(); ctx.fillStyle = '#FFCC00'; ctx.fill(); ctx.stroke(); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, -0.38, 0.08, 0, Math.PI * 2); ctx.arc(-0.38, -0.17, 0.06, 0, Math.PI * 2); ctx.arc(0.38, -0.17, 0.06, 0, Math.PI * 2); ctx.fill(); }
    else { // idol
      ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(-0.22, -0.2, 0.44, 0.6, 0.1); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -0.3, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 0.22, -0.3 + Math.sin(a) * 0.22); ctx.lineTo(Math.cos(a) * 0.34, -0.3 + Math.sin(a) * 0.34); ctx.strokeStyle = color; ctx.lineWidth = 0.06; ctx.stroke(); }
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(-0.1, -0.34, 0.06, 0.04); ctx.fillRect(0.04, -0.34, 0.06, 0.04);
    }
    ctx.restore();
  }

  function artifactSVG(id, color) {
    // Same artifacts as small inline SVGs for the menus.
    const c = color;
    const P = {
      jade: '<ellipse cx="20" cy="20" rx="11" ry="14" fill="' + c + '"/><rect x="13" y="16" width="5" height="3" fill="#1C1C1E" opacity=".5"/><rect x="22" y="16" width="5" height="3" fill="#1C1C1E" opacity=".5"/><rect x="16" y="25" width="8" height="2" fill="#1C1C1E" opacity=".5"/>',
      sundisc: '<circle cx="20" cy="20" r="13" fill="' + c + '"/><circle cx="20" cy="20" r="5" fill="#fff" opacity=".5"/><circle cx="20" cy="20" r="16" fill="none" stroke="' + c + '" stroke-width="2" stroke-dasharray="3 3"/>',
      moon: '<circle cx="20" cy="21" r="11" fill="' + c + '"/><circle cx="24" cy="19" r="8" fill="#5A6E8A"/><path d="M13 9l7-5 7 5" stroke="' + c + '" stroke-width="2" fill="none"/>',
      ring: '<circle cx="20" cy="23" r="9" fill="none" stroke="' + c + '" stroke-width="4"/><path d="M20 4l5 7-5 4-5-4z" fill="#8E44AD"/>',
      dagger: '<path d="M20 3l3 19h-6z" fill="#D1D1D6"/><rect x="13" y="22" width="14" height="3" fill="' + c + '"/><rect x="18" y="25" width="4" height="11" fill="' + c + '"/>',
      scarab: '<ellipse cx="20" cy="22" rx="9" ry="12" fill="' + c + '"/><circle cx="20" cy="9" r="4" fill="' + c + '"/><path d="M20 11v23" stroke="#1C1C1E" opacity=".4"/>',
      crown: '<path d="M6 30V15l7 6 7-13 7 13 7-6v15z" fill="#FFCC00"/><circle cx="20" cy="8" r="3" fill="' + c + '"/>',
      idol: '<rect x="12" y="17" width="16" height="20" rx="4" fill="' + c + '"/><circle cx="20" cy="12" r="7" fill="' + c + '"/><path d="M20 2v3M28 5l-2 2M12 5l2 2M31 12h-3M9 12h3" stroke="' + c + '" stroke-width="2"/>'
    };
    return '<svg viewBox="0 0 40 40" aria-hidden="true">' + (P[id] || P.idol) + '</svg>';
  }

  function levelArtSVG(theme) {
    const T = THEMES[theme];
    const sky = '<defs><linearGradient id="g' + theme + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + T.sky[0] + '"/><stop offset="1" stop-color="' + T.sky[2] + '"/></linearGradient></defs><rect width="240" height="92" fill="url(#g' + theme + ')"/>';
    let mid = '';
    if (theme === 'jungle') mid = '<path d="M0 60 Q40 40 80 58 T160 52 T240 56 V92 H0z" fill="#3F8F5A"/><g fill="#76A894"><rect x="140" y="40" width="70" height="8"/><rect x="148" y="32" width="54" height="8"/><rect x="156" y="24" width="38" height="8"/><rect x="166" y="16" width="18" height="8"/></g>';
    else if (theme === 'cave') mid = '<path d="M0 0h240v14l-20 18-14-16-22 26-18-24-24 20-16-18-22 22-20-20-24 18-20-22-20 14-20-18z" fill="#0A0F14"/><circle cx="120" cy="60" r="26" fill="#FFCC4D" opacity=".18"/>';
    else mid = '<g fill="rgba(0,0,0,.25)"><rect x="30" y="0" width="22" height="92"/><rect x="190" y="0" width="22" height="92"/></g><circle cx="120" cy="50" r="18" fill="#FFB020" opacity=".25"/>';
    const floor = '<rect y="72" width="240" height="20" fill="' + T.stone + '"/><rect y="72" width="240" height="4" fill="' + T.cap + '"/>';
    let fg = '';
    if (theme === 'traps') fg = '<path d="M90 72l5-9 5 9 5-9 5 9 5-9 5 9 5-9 5 9z" fill="#D1D1D6"/>';
    if (theme === 'treasure') fg = '<rect x="150" y="56" width="28" height="16" rx="3" fill="#8A5A33"/><rect x="150" y="56" width="28" height="5" fill="#FFCC00"/><circle cx="164" cy="50" r="10" fill="#FFD60A" opacity=".35"/>';
    if (theme === 'temple') fg = '<rect x="104" y="40" width="32" height="32" fill="' + T.stoneDark + '"/><circle cx="120" cy="54" r="5" fill="#5AC8FA"/>';
    return '<svg viewBox="0 0 240 92" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + sky + mid + floor + fg + '</svg>';
  }

  return { THEMES: THEMES, makeTiles: makeTiles, makeBackground: makeBackground, drawBackground: drawBackground,
    drawPlayer: drawPlayer, drawProfessor: drawProfessor, glow: glow, flame: flame, artifactShape: artifactShape,
    artifactSVG: artifactSVG, levelArtSVG: levelArtSVG, rnd: rnd };
})();
