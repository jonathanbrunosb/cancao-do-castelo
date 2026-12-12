/**
 * Arte original gerada localmente em Canvas 2D (sem arquivos externos).
 * Cada peça é uma textura separada para animação por camadas.
 * Inventário e trocas: docs/INVENTARIO.md. Para trocar por arte definitiva,
 * carregue uma imagem com a mesma chave em BootScene e remova a geração aqui.
 */
import Phaser from 'phaser';

type C2D = CanvasRenderingContext2D;

export function tex(cena: Phaser.Scene, chave: string, w: number, h: number, desenhar: (c: C2D, w: number, h: number) => void): string {
  if (cena.textures.exists(chave)) return chave;
  const t = cena.textures.createCanvas(chave, Math.ceil(w), Math.ceil(h));
  if (!t) return chave;
  const c = t.getContext();
  c.lineJoin = 'round'; c.lineCap = 'round';
  desenhar(c, w, h);
  t.refresh();
  return chave;
}

// ---------- utilidades ----------
export const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
function radial(c: C2D, x: number, y: number, r: number, cores: [number, string][], fx = -0.3, fy = -0.35) {
  const g = c.createRadialGradient(x + r * fx, y + r * fy, r * 0.05, x, y, r);
  cores.forEach(([p, cor]) => g.addColorStop(p, cor));
  return g;
}
function elipse(c: C2D, x: number, y: number, rx: number, ry: number, rot = 0) {
  c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
}
function retRed(c: C2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
}
function sombraSuave(c: C2D, cor = 'rgba(60,30,10,0.35)', blur = 18, dy = 6) {
  c.shadowColor = cor; c.shadowBlur = blur; c.shadowOffsetY = dy; c.shadowOffsetX = 0;
}
function semSombra(c: C2D) { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0; }
function contorno(c: C2D, cor: string, w = 3) { c.strokeStyle = cor; c.lineWidth = w; c.stroke(); }

/** Rosto expressivo usado nas flores, cogumelos e sino (olhos grandes, bochechas). */
function rosto(c: C2D, x: number, y: number, r: number, dormindo = false, feliz = true) {
  c.save();
  const ex = r * 0.36, ey = -r * 0.08, er = r * 0.2;
  for (const s of [-1, 1]) {
    if (dormindo) {
      c.beginPath(); c.arc(x + s * ex, y + ey, er * 0.8, 0.15 * Math.PI, 0.85 * Math.PI); contorno(c, '#4a2a14', r * 0.07);
    } else {
      elipse(c, x + s * ex, y + ey, er * 0.82, er); c.fillStyle = '#fff'; c.fill();
      elipse(c, x + s * ex + r * 0.02, y + ey + er * 0.12, er * 0.6, er * 0.7); c.fillStyle = radial(c, x + s * ex, y + ey + er * 0.1, er * 0.7, [[0, '#8a5a2b'], [0.6, '#4b2a12'], [1, '#2a160a']]); c.fill();
      elipse(c, x + s * ex - er * 0.2, y + ey - er * 0.25, er * 0.22, er * 0.25); c.fillStyle = '#fff'; c.fill();
      elipse(c, x + s * ex + er * 0.25, y + ey + er * 0.3, er * 0.1, er * 0.1); c.fillStyle = 'rgba(255,255,255,0.8)'; c.fill();
    }
    elipse(c, x + s * r * 0.55, y + r * 0.28, r * 0.16, r * 0.1); c.fillStyle = 'rgba(255,110,120,0.45)'; c.fill();
  }
  c.beginPath();
  if (feliz) { c.arc(x, y + r * 0.22, r * 0.2, 0.1 * Math.PI, 0.9 * Math.PI); c.closePath(); c.fillStyle = '#8b2c2c'; c.fill(); elipse(c, x, y + r * 0.38, r * 0.09, r * 0.05); c.fillStyle = '#ff8a8a'; c.fill(); }
  else { c.arc(x, y + r * 0.25, r * 0.1, 0.1 * Math.PI, 0.9 * Math.PI); contorno(c, '#6b2a1a', r * 0.05); }
  c.restore();
}

// ---------- flores (padrão do jardim, usado também no mapa) ----------
export const COR_FLOR = { vermelha: ['#ff6b5e', '#e02a2a', '#9e1414'], amarela: ['#fff38a', '#ffcc1a', '#d99000'], azul: ['#9fd0ff', '#3f8cff', '#1a4fb8'] } as const;
export type CorFlor = keyof typeof COR_FLOR;

export function flor(cena: Phaser.Scene, cor: CorFlor, aberta: boolean, dormindo = false): string {
  const k = `flor-${cor}-${aberta ? 'a' : 'f'}${dormindo ? '-z' : ''}`;
  return tex(cena, k, 300, 300, (c) => {
    const cx = 150, cy = 150, [cl, cm, cd] = COR_FLOR[cor];
    sombraSuave(c, 'rgba(80,40,0,0.3)', 14, 6);
    const n = cor === 'amarela' ? 5 : cor === 'vermelha' ? 6 : 5;
    const abre = aberta ? 1 : 0.62;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      c.save(); c.translate(cx, cy); c.rotate(a + Math.PI / 2);
      c.beginPath();
      if (cor === 'vermelha') { elipse(c, 0, -78 * abre, 50, 62 * abre); }
      else if (cor === 'amarela') { c.moveTo(-46, -20); c.quadraticCurveTo(-22, -110 * abre, 0, -132 * abre); c.quadraticCurveTo(22, -110 * abre, 46, -20); c.closePath(); }
      else { c.moveTo(-40, -30); c.bezierCurveTo(-50, -100 * abre, -10, -128 * abre, 0, -138 * abre); c.bezierCurveTo(10, -128 * abre, 50, -100 * abre, 40, -30); c.closePath(); }
      const g = c.createLinearGradient(0, -130 * abre, 0, 0); g.addColorStop(0, cl); g.addColorStop(0.55, cm); g.addColorStop(1, cd);
      c.fillStyle = g; c.fill();
      semSombra(c);
      c.beginPath(); c.moveTo(0, -30); c.lineTo(0, -110 * abre); contorno(c, 'rgba(255,255,255,0.35)', 5);
      c.restore(); sombraSuave(c, 'rgba(80,40,0,0.3)', 14, 6);
    }
    semSombra(c);
    elipse(c, cx, cy, 62, 60); c.fillStyle = radial(c, cx, cy, 62, [[0, '#fff3d6'], [0.7, '#ffd59a'], [1, '#e8a95e']]); c.fill();
    rosto(c, cx, cy + 4, 58, dormindo || !aberta, aberta);
  });
}

export function caule(cena: Phaser.Scene): string {
  return tex(cena, 'caule', 220, 330, (c) => {
    const g = c.createLinearGradient(95, 0, 125, 0); g.addColorStop(0, '#2e8b2e'); g.addColorStop(0.5, '#6fd06f'); g.addColorStop(1, '#2a7a2a');
    retRed(c, 98, 0, 24, 330, 12); c.fillStyle = g; c.fill();
    for (const s of [-1, 1]) {
      c.save(); c.translate(110, 230); c.scale(s, 1);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(40, -60, 100, -50, 105, -20); c.bezierCurveTo(90, 20, 30, 30, 0, 0);
      const gf = c.createLinearGradient(0, -50, 100, 20); gf.addColorStop(0, '#8fe08a'); gf.addColorStop(1, '#2d8a35'); c.fillStyle = gf; c.fill();
      c.beginPath(); c.moveTo(5, 0); c.quadraticCurveTo(50, -25, 98, -20); contorno(c, 'rgba(255,255,255,0.4)', 3);
      c.restore();
    }
  });
}

export function sombraContato(cena: Phaser.Scene): string {
  return tex(cena, 'sombra', 256, 64, (c) => {
    const g = c.createRadialGradient(128, 32, 4, 128, 32, 120);
    g.addColorStop(0, 'rgba(50,30,10,0.45)'); g.addColorStop(1, 'rgba(50,30,10,0)');
    c.save(); c.scale(1, 0.25); c.fillStyle = g; c.beginPath(); c.arc(128, 128, 120, 0, Math.PI * 2); c.fill(); c.restore();
  });
}

export function brilho(cena: Phaser.Scene): string {
  return tex(cena, 'brilho', 128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,250,210,1)'); g.addColorStop(0.3, 'rgba(255,230,140,0.6)'); g.addColorStop(1, 'rgba(255,200,80,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
}

export function polen(cena: Phaser.Scene): string {
  return tex(cena, 'polen', 24, 24, (c) => {
    const g = c.createRadialGradient(12, 12, 1, 12, 12, 11); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.5, '#ffd84a'); g.addColorStop(1, 'rgba(255,200,40,0)');
    c.fillStyle = g; c.fillRect(0, 0, 24, 24);
  });
}

// ---------- sino em forma de tulipa ----------
export function sinoTulipa(cena: Phaser.Scene, chave = 'sino', cor = '#ffcf4a', comRosto = false): string {
  return tex(cena, chave, 240, 260, (c) => {
    sombraSuave(c, 'rgba(90,50,0,0.35)', 16, 8);
    c.beginPath(); c.moveTo(40, 80); c.quadraticCurveTo(30, 200, 20, 215); c.quadraticCurveTo(120, 250, 220, 215); c.quadraticCurveTo(210, 200, 200, 80);
    c.quadraticCurveTo(185, 20, 160, 55); c.quadraticCurveTo(140, 10, 120, 50); c.quadraticCurveTo(100, 10, 80, 55); c.quadraticCurveTo(55, 20, 40, 80); c.closePath();
    const g = c.createLinearGradient(30, 0, 210, 0); g.addColorStop(0, '#b8860b'); g.addColorStop(0.35, '#fff2b0'); g.addColorStop(0.55, cor); g.addColorStop(1, '#a8700a');
    c.fillStyle = g; c.fill(); semSombra(c);
    c.beginPath(); c.moveTo(60, 90); c.quadraticCurveTo(55, 170, 50, 200); contorno(c, 'rgba(255,255,255,0.55)', 7);
    elipse(c, 120, 222, 26, 18); c.fillStyle = radial(c, 120, 222, 26, [[0, '#fff4c2'], [1, '#c48a10']]); c.fill();
    retRed(c, 112, 0, 16, 40, 6); c.fillStyle = '#8a5a1a'; c.fill();
    if (comRosto) rosto(c, 120, 150, 60, false, true);
  });
}

export function janelaTorre(cena: Phaser.Scene, acesa: boolean): string {
  return tex(cena, acesa ? 'janela-acesa' : 'janela-apagada', 60, 90, (c) => {
    retRed(c, 6, 6, 48, 78, [24, 24, 4, 4] as unknown as number); c.fillStyle = acesa ? radial(c, 30, 40, 50, [[0, '#fffbd0'], [0.6, '#ffd65a'], [1, '#f0a020']]) : '#3c4a78'; c.fill();
    c.beginPath(); c.moveTo(30, 8); c.lineTo(30, 84); c.moveTo(6, 44); c.lineTo(54, 44); contorno(c, '#e9c6d6', 4);
  });
}

// ---------- castelo rosa com torres azuis e sinos-tulipa ----------
export function castelo(cena: Phaser.Scene): string {
  return tex(cena, 'castelo', 900, 760, (c) => {
    const rosa = (x: number, w: number) => { const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#e7a6c0'); g.addColorStop(0.4, '#ffd8e6'); g.addColorStop(1, '#c98aa6'); return g; };
    const torre = (x: number, y: number, w: number, h: number, telhado: number) => {
      retRed(c, x, y, w, h, 6); c.fillStyle = rosa(x, w); c.fill();
      c.beginPath(); c.moveTo(x - 14, y + 4); c.lineTo(x + w / 2, y - telhado); c.lineTo(x + w + 14, y + 4); c.closePath();
      const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#2c4fa8'); g.addColorStop(0.45, '#6f9cff'); g.addColorStop(1, '#1f3a85'); c.fillStyle = g; c.fill();
      // sino-tulipa no topo
      const tx = x + w / 2, ty = y - telhado - 6;
      c.beginPath(); c.moveTo(tx - 14, ty); c.quadraticCurveTo(tx - 16, ty - 26, tx - 8, ty - 34); c.lineTo(tx, ty - 22); c.lineTo(tx + 8, ty - 34); c.quadraticCurveTo(tx + 16, ty - 26, tx + 14, ty); c.closePath();
      c.fillStyle = '#ffcf4a'; c.fill();
      for (let i = 0; i < 2; i++) { retRed(c, x + w / 2 - 12, y + 40 + i * 90, 24, 40, [12, 12, 2, 2] as unknown as number); c.fillStyle = '#5a6aa8'; c.fill(); }
    };
    sombraSuave(c, 'rgba(120,60,60,0.25)', 30, 12);
    retRed(c, 140, 380, 620, 360, 10); c.fillStyle = rosa(140, 620); c.fill(); semSombra(c);
    for (let i = 0; i < 12; i++) { c.fillStyle = '#f6c3d6'; c.fillRect(140 + i * 52, 362, 30, 24); }
    torre(60, 300, 120, 440, 140); torre(720, 300, 120, 440, 140);
    torre(250, 200, 110, 300, 150); torre(540, 200, 110, 300, 150);
    torre(390, 90, 120, 330, 170);
    c.beginPath(); c.moveTo(390, 740); c.lineTo(390, 600); c.arc(450, 600, 60, Math.PI, 0); c.lineTo(510, 740); c.closePath();
    c.fillStyle = radial(c, 450, 650, 110, [[0, '#ffe7a8'], [1, '#c77a3a']]); c.fill();
    for (let i = 0; i < 4; i++) { retRed(c, 190 + i * 155 + (i > 1 ? 40 : 0), 470, 44, 70, [22, 22, 4, 4] as unknown as number); c.fillStyle = '#4c5c98'; c.fill(); }
  });
}

// ---------- cenário ----------
export function ceu(cena: Phaser.Scene, w: number, h: number): string {
  return tex(cena, `ceu-${w}x${h}`, w, h, (c) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#8fc7f2'); g.addColorStop(0.45, '#cfe6f5'); g.addColorStop(0.75, '#ffe1b0'); g.addColorStop(1, '#ffc98a');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const sol = c.createRadialGradient(w * 0.12, h * 0.12, 10, w * 0.12, h * 0.12, Math.max(w, h) * 0.6);
    sol.addColorStop(0, 'rgba(255,240,190,0.95)'); sol.addColorStop(0.2, 'rgba(255,214,140,0.45)'); sol.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = sol; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      const x = ((i * 0.23 + 0.3) % 1) * w, y = h * (0.08 + (i % 3) * 0.06), s = 0.6 + (i % 2) * 0.4;
      c.fillStyle = 'rgba(255,255,255,0.85)';
      [[0, 0, 60], [50, -18, 50], [100, 0, 56], [50, 14, 48]].forEach(([dx, dy, r]) => { elipse(c, x + dx * s, y + dy * s, r * s, r * 0.7 * s); c.fill(); });
    }
  });
}

export function colinas(cena: Phaser.Scene, w: number, h: number): string {
  return tex(cena, `colinas-${w}x${h}`, w, h, (c) => {
    const camada = (base: number, amp: number, cores: [string, string], fase: number) => {
      c.beginPath(); c.moveTo(0, h);
      for (let x = 0; x <= w; x += 20) c.lineTo(x, base + Math.sin(x / w * Math.PI * 2.2 + fase) * amp + Math.sin(x / w * 9 + fase) * amp * 0.2);
      c.lineTo(w, h); c.closePath();
      const g = c.createLinearGradient(0, base - amp, 0, h); g.addColorStop(0, cores[0]); g.addColorStop(1, cores[1]); c.fillStyle = g; c.fill();
    };
    camada(h * 0.55, h * 0.06, ['#9cc59a', '#6f9f6a'], 1);
    camada(h * 0.64, h * 0.05, ['#8cc56a', '#5a9a44'], 2.4);
  });
}

export function gramado(cena: Phaser.Scene, w: number, h: number): string {
  return tex(cena, `grama-${w}x${h}`, w, h, (c) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9ed46a'); g.addColorStop(0.5, '#6fb84a'); g.addColorStop(1, '#4a9a36');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const luz = c.createRadialGradient(w * 0.3, 0, 10, w * 0.3, 0, w * 0.8); luz.addColorStop(0, 'rgba(255,230,150,0.35)'); luz.addColorStop(1, 'rgba(255,230,150,0)');
    c.fillStyle = luz; c.fillRect(0, 0, w, h);
    let s = 7;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < w * h / 900; i++) {
      const x = r() * w, y = r() * h, l = 6 + r() * 14 * (0.4 + y / h);
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 2, y - l * 0.6, x + (r() - 0.5) * 6, y - l);
      c.strokeStyle = r() > 0.5 ? 'rgba(190,240,120,0.5)' : 'rgba(40,110,40,0.35)'; c.lineWidth = 2; c.stroke();
    }
    for (let i = 0; i < w * h / 40000; i++) { const x = r() * w, y = r() * h; for (let p = 0; p < 5; p++) { elipse(c, x + Math.cos(p * 1.26) * 6, y + Math.sin(p * 1.26) * 4, 5, 3.5); c.fillStyle = '#fff'; c.fill(); } elipse(c, x, y, 3, 3); c.fillStyle = '#ffd23a'; c.fill(); }
  });
}

export function arbusto(cena: Phaser.Scene, chave: string, flores: boolean, w = 360, h = 240): string {
  return tex(cena, chave, w, h, (c) => {
    let s = chave.length * 97;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    sombraSuave(c, 'rgba(30,60,20,0.3)', 20, 10);
    for (let i = 0; i < 14; i++) {
      const x = w * 0.15 + r() * w * 0.7, y = h * 0.35 + r() * h * 0.45, rr = h * (0.18 + r() * 0.14);
      elipse(c, x, y, rr, rr * 0.9); c.fillStyle = radial(c, x, y, rr, [[0, '#a9e07a'], [0.6, '#55a840'], [1, '#2f7a2c']]); c.fill();
    }
    semSombra(c);
    if (flores) for (let i = 0; i < 22; i++) {
      const x = w * 0.15 + r() * w * 0.7, y = h * 0.25 + r() * h * 0.45;
      for (let p = 0; p < 5; p++) { elipse(c, x + Math.cos(p * 1.26) * 9, y + Math.sin(p * 1.26) * 9, 8, 8); c.fillStyle = r() > 0.3 ? '#ff8ec0' : '#ffb3d6'; c.fill(); }
      elipse(c, x, y, 5, 5); c.fillStyle = '#fff2a8'; c.fill();
    }
  });
}

export function arvore(cena: Phaser.Scene): string {
  return tex(cena, 'arvore', 520, 640, (c) => {
    c.beginPath(); c.moveTo(220, 640); c.bezierCurveTo(230, 450, 200, 380, 160, 300); c.lineTo(210, 300); c.bezierCurveTo(250, 380, 290, 300, 330, 260); c.lineTo(350, 280); c.bezierCurveTo(300, 360, 290, 450, 310, 640); c.closePath();
    const g = c.createLinearGradient(200, 0, 320, 0); g.addColorStop(0, '#5a3a20'); g.addColorStop(0.5, '#9a6a40'); g.addColorStop(1, '#4a2e18'); c.fillStyle = g; c.fill();
    let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    sombraSuave(c, 'rgba(30,60,20,0.25)', 24, 10);
    for (let i = 0; i < 26; i++) { const x = 60 + r() * 400, y = 60 + r() * 260, rr = 60 + r() * 50; elipse(c, x, y, rr, rr * 0.8); c.fillStyle = radial(c, x, y, rr, [[0, '#d6f08a'], [0.55, '#7cbc4a'], [1, '#3e8a34']]); c.fill(); }
  });
}

// ---------- personagens: Bibi e borboleta ----------
export function bibi(cena: Phaser.Scene): void {
  tex(cena, 'bibi-corpo', 200, 170, (c) => {
    sombraSuave(c, 'rgba(90,60,0,0.3)', 10, 4);
    elipse(c, 110, 100, 72, 58); c.fillStyle = radial(c, 110, 100, 72, [[0, '#fff2a0'], [0.6, '#ffc21a'], [1, '#c88a00']]); c.fill(); semSombra(c);
    c.save(); elipse(c, 110, 100, 72, 58); c.clip();
    for (const x of [92, 130, 166]) { retRed(c, x, 30, 16, 140, 8); c.fillStyle = '#3a2a1a'; c.fill(); }
    c.restore();
    elipse(c, 62, 80, 46, 44); c.fillStyle = radial(c, 62, 80, 46, [[0, '#fff7c8'], [0.7, '#ffd040'], [1, '#d09a10']]); c.fill();
    rosto(c, 58, 84, 40, false, true);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(56 + s * 14, 42); c.quadraticCurveTo(50 + s * 22, 14, 44 + s * 30, 10); contorno(c, '#3a2a1a', 4); elipse(c, 44 + s * 30, 10, 7, 7); c.fillStyle = '#3a2a1a'; c.fill(); }
  });
  tex(cena, 'bibi-asa', 110, 90, (c) => {
    elipse(c, 55, 45, 48, 34, -0.4); c.fillStyle = 'rgba(235,248,255,0.75)'; c.fill(); contorno(c, 'rgba(170,200,230,0.9)', 3);
    c.beginPath(); c.moveTo(20, 60); c.quadraticCurveTo(55, 40, 90, 25); contorno(c, 'rgba(170,200,230,0.7)', 2);
  });
  sinoTulipa(cena, 'bibi-sino', '#ffd84a');
}

export function borboleta(cena: Phaser.Scene): void {
  tex(cena, 'borboleta-asa', 120, 120, (c) => {
    c.beginPath(); c.moveTo(10, 60); c.bezierCurveTo(10, 0, 110, -10, 100, 50); c.bezierCurveTo(95, 70, 40, 70, 10, 60); c.closePath();
    c.fillStyle = radial(c, 60, 40, 70, [[0, '#fff0f8'], [0.5, '#ff9ad0'], [1, '#c2408a']]); c.fill();
    c.beginPath(); c.moveTo(10, 62); c.bezierCurveTo(30, 110, 90, 120, 80, 80); c.closePath(); c.fillStyle = '#b98cff'; c.fill();
    elipse(c, 64, 38, 12, 10); c.fillStyle = 'rgba(255,255,255,0.8)'; c.fill();
  });
  tex(cena, 'borboleta-corpo', 30, 90, (c) => { retRed(c, 9, 10, 12, 70, 6); c.fillStyle = '#5a3a6a'; c.fill(); elipse(c, 15, 12, 10, 10); c.fill(); });
}

// ---------- crianças (peças articuladas) ----------
export interface EstiloCrianca { pele: [string, string]; cabelo: [string, string]; estilo: 'cachos' | 'ondulado' | 'liso'; roupa: 'vestido' | 'baleias' | 'estampada'; calca: string | null; sapato: 'sandalia' | 'tenis'; laco?: string }

export const ESTILOS: Record<string, EstiloCrianca> = {
  'crianca-gigi': { pele: ['#f6cfae', '#d79a76'], cabelo: ['#7a4a2a', '#3e2414'], estilo: 'cachos', roupa: 'vestido', calca: null, sapato: 'sandalia', laco: '#2f5fd0' },
  'crianca-joaquim': { pele: ['#f8d6b6', '#dca27e'], cabelo: ['#6a4126', '#3a2214'], estilo: 'ondulado', roupa: 'baleias', calca: '#3c5a8c', sapato: 'tenis' },
  'crianca-tel': { pele: ['#fadbbd', '#e0aa86'], cabelo: ['#5a3a22', '#33200f'], estilo: 'liso', roupa: 'estampada', calca: '#dfe8f0', sapato: 'tenis' }
};

export function crianca(cena: Phaser.Scene, modelo: string): void {
  const e = ESTILOS[modelo];
  const k = modelo;
  // cabeça (rosto + cabelo da frente). Olhos são peças separadas.
  tex(cena, `${k}-cabeca`, 240, 240, (c) => {
    if (e.estilo === 'cachos') {
      for (let i = 0; i < 26; i++) { const a = Math.PI * (0.95 + (i / 25) * 1.1); const x = 120 + Math.cos(a) * 100, y = 120 + Math.sin(a) * 96; elipse(c, x, y, 26, 26); c.fillStyle = radial(c, x, y, 26, [[0, e.cabelo[0]], [1, e.cabelo[1]]]); c.fill(); }
    }
    for (const s of [-1, 1]) { elipse(c, 120 + s * 92, 130, 18, 24); c.fillStyle = e.pele[1]; c.fill(); }
    elipse(c, 120, 128, 90, 92); c.fillStyle = radial(c, 120, 128, 92, [[0, '#fff0e0'], [0.45, e.pele[0]], [1, e.pele[1]]]); c.fill();
    for (const s of [-1, 1]) { elipse(c, 120 + s * 52, 160, 18, 11); c.fillStyle = 'rgba(255,120,120,0.35)'; c.fill(); }
    elipse(c, 120, 150, 8, 6); c.fillStyle = e.pele[1]; c.fill();
    c.beginPath(); c.arc(120, 172, 22, 0.12 * Math.PI, 0.88 * Math.PI); c.closePath(); c.fillStyle = '#8b2c2c'; c.fill();
    elipse(c, 120, 186, 10, 5); c.fillStyle = '#ff9a9a'; c.fill();
    // cabelo
    c.beginPath();
    if (e.estilo === 'cachos') {
      c.moveTo(30, 120); c.bezierCurveTo(30, 20, 210, 10, 212, 120); c.bezierCurveTo(190, 70, 150, 60, 120, 70); c.bezierCurveTo(90, 60, 50, 75, 30, 120);
    } else if (e.estilo === 'ondulado') {
      c.moveTo(32, 120); c.bezierCurveTo(20, 20, 220, 10, 210, 120); c.quadraticCurveTo(200, 80, 180, 78); c.quadraticCurveTo(160, 60, 140, 76); c.quadraticCurveTo(120, 56, 100, 76); c.quadraticCurveTo(80, 60, 62, 80); c.quadraticCurveTo(40, 85, 32, 120);
    } else {
      c.moveTo(34, 115); c.bezierCurveTo(30, 30, 210, 30, 206, 115); c.lineTo(196, 92); c.lineTo(60, 82); c.closePath();
    }
    c.fillStyle = radial(c, 110, 50, 120, [[0, e.cabelo[0]], [1, e.cabelo[1]]]); c.fill();
    if (e.estilo !== 'liso') for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(50 + i * 18, 60 + Math.abs(4 - i) * 6, 12, Math.PI, 0); contorno(c, 'rgba(255,220,180,0.25)', 3); }
    if (e.laco) {
      c.save(); c.translate(70, 46); c.rotate(-0.4);
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * 40, -34, s * 46, 0); c.quadraticCurveTo(s * 40, 30, 0, 0); c.fillStyle = e.laco; c.fill(); }
      elipse(c, 0, 0, 10, 10); c.fillStyle = '#1e3f9a'; c.fill(); c.restore();
    }
  });
  if (e.estilo === 'cachos') tex(cena, `${k}-cabelo-tras`, 280, 300, (c) => {
    for (let i = 0; i < 40; i++) { const x = 40 + (i % 8) * 28 + (i % 2) * 8, y = 110 + Math.floor(i / 8) * 34; elipse(c, x, y, 24, 22); c.fillStyle = radial(c, x, y, 24, [[0, e.cabelo[0]], [1, e.cabelo[1]]]); c.fill(); }
  });
  tex(cena, `${k}-olho`, 44, 52, (c) => { elipse(c, 22, 26, 20, 24); c.fillStyle = '#fff'; c.fill(); contorno(c, 'rgba(80,40,20,0.3)', 2); });
  tex(cena, `${k}-iris`, 30, 34, (c) => {
    elipse(c, 15, 17, 13, 15); c.fillStyle = radial(c, 15, 17, 15, [[0, '#9a6a3a'], [0.6, '#4e2a12'], [1, '#22110a']]); c.fill();
    elipse(c, 10, 10, 5, 5); c.fillStyle = '#fff'; c.fill(); elipse(c, 20, 23, 2.5, 2.5); c.fill();
  });
  tex(cena, `${k}-palpebra`, 46, 54, (c) => { elipse(c, 23, 27, 22, 26); c.fillStyle = e.pele[0]; c.fill(); c.beginPath(); c.arc(23, 30, 18, 0.1 * Math.PI, 0.9 * Math.PI); contorno(c, '#5a3020', 3); });
  // tronco com estampa
  tex(cena, `${k}-tronco`, 200, 230, (c) => {
    c.beginPath();
    if (e.roupa === 'vestido') { c.moveTo(60, 0); c.lineTo(140, 0); c.lineTo(150, 80); c.quadraticCurveTo(200, 200, 196, 226); c.quadraticCurveTo(100, 240, 4, 226); c.quadraticCurveTo(0, 200, 50, 80); c.closePath(); }
    else { retRed(c, 40, 0, 120, 150, 30); }
    const base = e.roupa === 'vestido' ? ['#dfe8ff', '#3b62c8'] : e.roupa === 'baleias' ? ['#2a3f70', '#13213f'] : ['#fbf7ef', '#d9d2c0'];
    c.fillStyle = radial(c, 100, 60, 180, [[0, base[0]], [1, base[1]]]); c.fill();
    c.save(); c.clip();
    let s = k.length * 31; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 40; i++) {
      const x = r() * 200, y = r() * 230;
      if (e.roupa === 'vestido') { for (let p = 0; p < 5; p++) { elipse(c, x + Math.cos(p * 1.26) * 7, y + Math.sin(p * 1.26) * 7, 6, 4, p); c.fillStyle = r() > 0.5 ? '#ffffff' : '#1f3f9a'; c.fill(); } }
      else if (e.roupa === 'baleias') { elipse(c, x, y, 10, 6); c.fillStyle = '#cfe0ff'; c.fill(); c.beginPath(); c.moveTo(x + 9, y); c.lineTo(x + 16, y - 6); c.lineTo(x + 16, y + 5); c.fill(); }
      else { const cores = ['#ff9f6b', '#5fbf9a', '#ffcf4a', '#6aa0ff']; elipse(c, x, y, 6, 6); c.fillStyle = cores[i % 4]; c.fill(); }
    }
    c.restore();
    if (e.roupa === 'estampada') for (const x of [62, 138]) { retRed(c, x - 6, 0, 12, 150, 5); c.fillStyle = '#7d9ab8'; c.fill(); }
    if (e.roupa !== 'vestido') { c.beginPath(); c.moveTo(80, 0); c.lineTo(100, 26); c.lineTo(120, 0); c.fillStyle = 'rgba(255,255,255,0.9)'; c.fill(); }
    if (e.calca) { retRed(c, 42, 130, 116, 70, 16); c.fillStyle = radial(c, 100, 150, 90, [[0, e.calca], [1, '#00000033']]); c.fill(); }
  });
  tex(cena, `${k}-braco`, 50, 130, (c) => {
    retRed(c, 10, 0, 30, 100, 15); c.fillStyle = radial(c, 25, 40, 70, [[0, e.pele[0]], [1, e.pele[1]]]); c.fill();
    retRed(c, 6, 0, 38, 34, 14); c.fillStyle = e.roupa === 'vestido' ? '#c9d7ff' : e.roupa === 'baleias' ? '#2a3f70' : '#f3eee2'; c.fill();
    elipse(c, 25, 106, 18, 18); c.fillStyle = radial(c, 25, 106, 18, [[0, e.pele[0]], [1, e.pele[1]]]); c.fill();
  });
  tex(cena, `${k}-perna`, 56, 140, (c) => {
    retRed(c, 14, 0, 28, 112, 13); c.fillStyle = radial(c, 28, 40, 80, [[0, e.pele[0]], [1, e.pele[1]]]); c.fill();
    if (e.sapato === 'sandalia') {
      retRed(c, 4, 112, 50, 22, 10); c.fillStyle = '#e0b040'; c.fill(); retRed(c, 14, 100, 28, 8, 4); c.fillStyle = '#f4cf5a'; c.fill();
    } else { retRed(c, 2, 106, 54, 32, 14); c.fillStyle = radial(c, 28, 112, 40, [[0, '#ffffff'], [1, '#c9d2dc']]); c.fill(); c.beginPath(); c.moveTo(4, 128); c.lineTo(54, 128); contorno(c, '#9aa8b8', 3); }
  });
}

// ---------- lago ----------
export function pato(cena: Phaser.Scene, chave: string, filhote: boolean): string {
  const s = filhote ? 0.55 : 1;
  return tex(cena, chave, 260 * s, 220 * s, (c) => {
    c.scale(s, s);
    sombraSuave(c, 'rgba(120,80,0,0.3)', 12, 6);
    elipse(c, 130, 140, 100, 62); c.fillStyle = radial(c, 120, 120, 110, [[0, '#fff9c8'], [0.6, '#ffd83a'], [1, '#e0a800']]); c.fill(); semSombra(c);
    c.beginPath(); c.moveTo(210, 120); c.quadraticCurveTo(250, 80, 240, 140); c.closePath(); c.fillStyle = '#ffcc20'; c.fill();
    elipse(c, 80, 70, 50, 48); c.fillStyle = radial(c, 80, 60, 50, [[0, '#fffbd8'], [0.7, '#ffd83a'], [1, '#e0a800']]); c.fill();
    c.beginPath(); c.moveTo(36, 72); c.quadraticCurveTo(0, 74, 10, 90); c.quadraticCurveTo(30, 96, 44, 86); c.closePath(); c.fillStyle = '#ff8a1a'; c.fill();
    elipse(c, 72, 60, 9, 11); c.fillStyle = '#2a1a0a'; c.fill(); elipse(c, 69, 56, 3.5, 3.5); c.fillStyle = '#fff'; c.fill();
    elipse(c, 140, 130, 46, 26, -0.2); c.fillStyle = 'rgba(255,240,170,0.8)'; c.fill();
  });
}

export function folhaLago(cena: Phaser.Scene): string {
  return tex(cena, 'folha-lago', 300, 220, (c) => {
    sombraSuave(c, 'rgba(0,50,60,0.35)', 14, 6);
    c.beginPath(); c.ellipse(150, 110, 140, 96, 0, 0.12, Math.PI * 2 - 0.12); c.lineTo(150, 110); c.closePath();
    c.fillStyle = radial(c, 150, 110, 150, [[0, '#a6e07a'], [0.7, '#4ea84a'], [1, '#2e7a3a']]); c.fill(); semSombra(c);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.3; c.beginPath(); c.moveTo(150, 110); c.lineTo(150 + Math.cos(a) * 120, 110 + Math.sin(a) * 80); contorno(c, 'rgba(220,255,200,0.4)', 3); }
  });
}

export function lirio(cena: Phaser.Scene): string {
  return tex(cena, 'lirio', 140, 110, (c) => {
    for (let i = 0; i < 8; i++) { c.save(); c.translate(70, 70); c.rotate((i / 8) * Math.PI - Math.PI); elipse(c, 0, -32, 14, 32); c.fillStyle = radial(c, 0, -30, 34, [[0, '#ffffff'], [1, '#ff9ccf']]); c.fill(); c.restore(); }
    elipse(c, 70, 66, 14, 10); c.fillStyle = '#ffd23a'; c.fill();
  });
}

export function agua(cena: Phaser.Scene, w: number, h: number): string {
  return tex(cena, `agua-${w}x${h}`, w, h, (c) => {
    elipse(c, w / 2, h / 2, w / 2 - 8, h / 2 - 8);
    c.fillStyle = radial(c, w / 2, h / 2, w / 2, [[0, '#9ef0ff'], [0.6, '#3cc6e0'], [1, '#1f8fb8']], 0, -0.2); c.fill();
    c.lineWidth = 18; c.strokeStyle = '#c9b89a'; c.stroke();
    c.save(); c.clip();
    for (let i = 0; i < 40; i++) { const x = (i * 97) % w, y = (i * 53) % h; c.beginPath(); c.ellipse(x, y, 40, 8, 0, 0, Math.PI); contorno(c, 'rgba(255,255,255,0.25)', 3); }
    c.restore();
  });
}

export function bolha(cena: Phaser.Scene, cheia: boolean): string {
  return tex(cena, cheia ? 'bolha-cheia' : 'bolha-vazia', 90, 90, (c) => {
    elipse(c, 45, 45, 38, 38);
    c.fillStyle = cheia ? radial(c, 45, 45, 40, [[0, '#ffffff'], [0.5, '#bff4ff'], [1, '#4ac2e8']]) : 'rgba(255,255,255,0.18)'; c.fill();
    contorno(c, 'rgba(255,255,255,0.9)', 4);
    elipse(c, 32, 30, 9, 6, -0.6); c.fillStyle = 'rgba(255,255,255,0.9)'; c.fill();
  });
}

// ---------- ponte ----------
export type FormaPeca = 'circulo' | 'quadrado' | 'triangulo';
export const COR_FORMA: Record<FormaPeca, [string, string]> = { circulo: ['#6fb0ff', '#1f5fc8'], quadrado: ['#ff7a7a', '#c82a2a'], triangulo: ['#ffe36a', '#d9a000'] };

function caminhoForma(c: C2D, f: FormaPeca, cx: number, cy: number, r: number) {
  c.beginPath();
  if (f === 'circulo') c.arc(cx, cy, r, 0, Math.PI * 2);
  else if (f === 'quadrado') c.roundRect(cx - r * 0.9, cy - r * 0.9, r * 1.8, r * 1.8, r * 0.18);
  else { c.moveTo(cx, cy - r * 1.05); c.lineTo(cx + r * 1.05, cy + r * 0.8); c.lineTo(cx - r * 1.05, cy + r * 0.8); c.closePath(); }
}

export function peca(cena: Phaser.Scene, f: FormaPeca): string {
  return tex(cena, `peca-${f}`, 200, 200, (c) => {
    sombraSuave(c, 'rgba(60,30,0,0.35)', 12, 8);
    caminhoForma(c, f, 100, 100, 78); c.fillStyle = radial(c, 100, 100, 90, [[0, '#ffffff'], [0.25, COR_FORMA[f][0]], [1, COR_FORMA[f][1]]]); c.fill();
    semSombra(c); c.lineWidth = 8; c.strokeStyle = 'rgba(255,255,255,0.75)'; c.stroke();
    // veio de madeira para reforçar que é um bloco (não só cor)
    caminhoForma(c, f, 100, 100, 40); contorno(c, 'rgba(255,255,255,0.35)', 5);
  });
}

export function cavidade(cena: Phaser.Scene, f: FormaPeca, cheia = false): string {
  return tex(cena, `cav-${f}${cheia ? '-ok' : ''}`, 200, 200, (c) => {
    caminhoForma(c, f, 100, 100, 82); c.fillStyle = cheia ? 'rgba(255,240,180,0.3)' : 'rgba(60,30,10,0.55)'; c.fill();
    c.setLineDash([16, 12]); c.lineWidth = 9; c.strokeStyle = '#fff6d8'; c.stroke(); c.setLineDash([]);
  });
}

export function tabua(cena: Phaser.Scene, w: number): string {
  return tex(cena, `tabua-${w}`, w, 220, (c) => {
    retRed(c, 4, 20, w - 8, 180, 22);
    const g = c.createLinearGradient(0, 20, 0, 200); g.addColorStop(0, '#e0a868'); g.addColorStop(0.5, '#b87a3e'); g.addColorStop(1, '#8a5428'); c.fillStyle = g; c.fill();
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(20, 50 + i * 32); c.bezierCurveTo(w * 0.3, 40 + i * 32, w * 0.6, 62 + i * 32, w - 20, 50 + i * 32); contorno(c, 'rgba(90,50,20,0.35)', 3); }
    for (const x of [30, w - 30]) { elipse(c, x, 40, 9, 9); c.fillStyle = '#6a4020'; c.fill(); }
  });
}

// ---------- bosque ----------
export function cogumelo(cena: Phaser.Scene, i: number, aceso: boolean): string {
  const cores = [['#c58aff', '#7a3ac8'], ['#ff8a7a', '#c83a2a'], ['#7ac8ff', '#2a6ac8']][i];
  return tex(cena, `cogumelo-${i}${aceso ? '-aceso' : ''}`, 320, 340, (c) => {
    if (aceso) { const g = c.createRadialGradient(160, 140, 10, 160, 150, 170); g.addColorStop(0, 'rgba(255,250,200,0.9)'); g.addColorStop(1, 'rgba(255,240,150,0)'); c.fillStyle = g; c.fillRect(0, 0, 320, 340); }
    c.beginPath(); c.moveTo(120, 330); c.quadraticCurveTo(110, 220, 130, 170); c.lineTo(190, 170); c.quadraticCurveTo(210, 220, 200, 330); c.closePath();
    c.fillStyle = radial(c, 160, 240, 110, [[0, '#fffaf0'], [1, '#e0cfb0']]); c.fill();
    rosto(c, 160, 250, 46, !aceso, aceso);
    sombraSuave(c, 'rgba(60,20,60,0.35)', 16, 8);
    c.beginPath(); c.moveTo(20, 180); c.bezierCurveTo(20, 40, 300, 40, 300, 180); c.quadraticCurveTo(160, 205, 20, 180); c.closePath();
    c.fillStyle = radial(c, 140, 90, 190, [[0, aceso ? '#ffffff' : cores[0]], [0.3, cores[0]], [1, cores[1]]]); c.fill(); semSombra(c);
    for (const [x, y, r] of [[90, 110, 20], [170, 80, 16], [235, 125, 18], [140, 150, 12]]) { elipse(c, x, y, r, r * 0.8); c.fillStyle = 'rgba(255,255,255,0.85)'; c.fill(); }
    // nota musical gravada no chapéu para distinguir sem cor: 1, 2 ou 3 notas
    c.fillStyle = 'rgba(255,255,255,0.95)';
    for (let n = 0; n <= i; n++) { const x = 130 + n * 26 - i * 13; elipse(c, x, 150, 9, 7, -0.4); c.fill(); c.fillRect(x + 6, 118, 4, 32); }
  });
}

// ---------- interface ----------
export function botaoRedondo(cena: Phaser.Scene, chave: string, desenho: (c: C2D) => void): string {
  return tex(cena, chave, 140, 140, (c) => {
    sombraSuave(c, 'rgba(80,40,0,0.35)', 12, 5);
    elipse(c, 70, 70, 60, 60); c.fillStyle = radial(c, 70, 70, 60, [[0, '#ffffff'], [1, '#f1e4cc']]); c.fill(); semSombra(c);
    desenho(c);
  });
}

export function iconesInterface(cena: Phaser.Scene): void {
  botaoRedondo(cena, 'ui-casa', (c) => {
    c.beginPath(); c.moveTo(70, 34); c.lineTo(106, 66); c.lineTo(96, 66); c.lineTo(96, 100); c.lineTo(44, 100); c.lineTo(44, 66); c.lineTo(34, 66); c.closePath(); c.fillStyle = '#2f5fb3'; c.fill();
    retRed(c, 62, 76, 16, 24, 4); c.fillStyle = '#fff'; c.fill();
  });
  botaoRedondo(cena, 'ui-som', (c) => {
    c.beginPath(); c.moveTo(38, 58); c.lineTo(54, 58); c.lineTo(74, 40); c.lineTo(74, 100); c.lineTo(54, 82); c.lineTo(38, 82); c.closePath(); c.fillStyle = '#2f5fb3'; c.fill();
    for (const r of [16, 28]) { c.beginPath(); c.arc(76, 70, r, -0.8, 0.8); contorno(c, '#2f5fb3', 6); }
  });
  botaoRedondo(cena, 'ui-play', (c) => { c.beginPath(); c.moveTo(56, 40); c.lineTo(100, 70); c.lineTo(56, 100); c.closePath(); c.fillStyle = '#3aa35a'; c.fill(); });
  botaoRedondo(cena, 'ui-mapa', (c) => {
    c.beginPath(); c.moveTo(34, 44); c.lineTo(58, 36); c.lineTo(82, 44); c.lineTo(106, 36); c.lineTo(106, 96); c.lineTo(82, 104); c.lineTo(58, 96); c.lineTo(34, 104); c.closePath(); c.fillStyle = '#f2c46a'; c.fill(); contorno(c, '#8a5a1a', 4);
    c.beginPath(); c.moveTo(46, 84); c.quadraticCurveTo(66, 60, 92, 58); c.setLineDash([6, 6]); contorno(c, '#c0392b', 4); c.setLineDash([]);
  });
  botaoRedondo(cena, 'ui-cadeado', (c) => {
    retRed(c, 44, 64, 52, 40, 8); c.fillStyle = '#7a5a3a'; c.fill();
    c.beginPath(); c.arc(70, 64, 16, Math.PI, 0); contorno(c, '#7a5a3a', 7);
  });
  botaoRedondo(cena, 'ui-tartaruga', (c) => {
    elipse(c, 70, 76, 34, 22); c.fillStyle = '#4a9a5a'; c.fill(); elipse(c, 108, 76, 10, 9); c.fillStyle = '#8acb6a'; c.fill();
    for (const x of [48, 92]) { elipse(c, x, 98, 7, 6); c.fill(); }
    c.beginPath(); c.moveTo(48, 72); c.lineTo(92, 72); contorno(c, '#2a6a3a', 3);
  });
  botaoRedondo(cena, 'ui-lebre', (c) => {
    elipse(c, 66, 82, 30, 20); c.fillStyle = '#c9a07a'; c.fill(); elipse(c, 96, 66, 14, 13); c.fill();
    for (const x of [92, 102]) { elipse(c, x, 40, 5, 18, 0.2); c.fill(); }
    elipse(c, 36, 78, 8, 8); c.fillStyle = '#fff'; c.fill();
  });
  tex(cena, 'mao', 120, 150, (c) => {
    sombraSuave(c, 'rgba(0,0,0,0.3)', 10, 4);
    c.beginPath(); c.moveTo(48, 10); c.quadraticCurveTo(60, 0, 68, 12); c.lineTo(70, 66); c.quadraticCurveTo(100, 60, 104, 80); c.lineTo(100, 120); c.quadraticCurveTo(90, 146, 60, 146); c.quadraticCurveTo(30, 146, 22, 118); c.lineTo(14, 84); c.quadraticCurveTo(20, 72, 34, 82); c.lineTo(46, 92); c.closePath();
    c.fillStyle = '#fff'; c.fill(); semSombra(c); contorno(c, '#6a4a2a', 5);
  });
  tex(cena, 'anel-foco', 260, 260, (c) => { elipse(c, 130, 130, 118, 118); c.setLineDash([22, 14]); contorno(c, '#ffffff', 10); c.setLineDash([]); elipse(c, 130, 130, 124, 124); contorno(c, '#2f5fb3', 4); });
  tex(cena, 'livro', 260, 200, (c) => {
    sombraSuave(c); retRed(c, 10, 20, 240, 160, 18); c.fillStyle = '#c0392b'; c.fill(); semSombra(c);
    retRed(c, 24, 30, 212, 140, 12); c.fillStyle = '#e74c3c'; c.fill();
    c.fillStyle = '#ffd84a'; for (let i = 0; i < 5; i++) { c.beginPath(); const a = i / 5 * Math.PI * 2 - Math.PI / 2; c.arc(130 + Math.cos(a) * 34, 100 + Math.sin(a) * 34, 10, 0, Math.PI * 2); c.fill(); }
  });
  tex(cena, 'palco', 900, 260, (c) => {
    sombraSuave(c, 'rgba(60,20,0,0.3)', 24, 10);
    elipse(c, 450, 120, 440, 110); const g = c.createLinearGradient(0, 20, 0, 240); g.addColorStop(0, '#e9b676'); g.addColorStop(1, '#a8682e'); c.fillStyle = g; c.fill(); semSombra(c);
    elipse(c, 450, 110, 400, 86); c.fillStyle = 'rgba(255,240,200,0.35)'; c.fill();
  });
}
