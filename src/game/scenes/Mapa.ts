import Phaser from 'phaser';
import { audio } from '../../audio/motor';
import { narrador } from '../../audio/voz';
import { FASES, type FaseId } from '../../state/save';
import { Bibi, Crianca } from '../actors/atores';
import { G, fator } from '../global';
import { CenaBase, type PontoAjuda } from './CenaBase';

const CENA: Record<FaseId, string> = { jardim: 'Jardim', ponte: 'Ponte', lago: 'Lago', bosque: 'Eco', festa: 'Festa' };
let posicaoMapa = 0; // parâmetro t da trilha onde a turma está

/** Mapa vivo: trilha luminosa, destino novo em destaque, visitas livres. */
export class Mapa extends CenaBase {
  constructor() { super('Mapa'); }
  private trilha!: Phaser.Curves.Spline;
  private tNos: number[] = [];
  private nos: Phaser.GameObjects.Container[] = [];
  private grupo: Crianca[] = [];
  private andando = false;
  private luz!: Phaser.GameObjects.Graphics;
  private locais: Phaser.Math.Vector2[] = [];
  private mundo = { s: 1, oy: 0, iw: 1920 };

  create(dados: { revelar?: boolean }) {
    this.base();
    this.nos = []; this.grupo = []; this.andando = false;
    const { W, H, retrato } = this;
    // Ilustração do vale (arte do responsável). Em retrato o vale fica maior e a câmera acompanha a turma.
    const s = retrato ? (H * 0.66) / 941 : Math.max(W / 1672, H / 941);
    const iw = 1672 * s, ih = 941 * s, oy = retrato ? (H - ih) / 2 : (H - ih) / 2;
    if (retrato) {
      this.add.rectangle(0, 0, iw, oy + 4, 0x8fc7f2).setOrigin(0);
      const g = this.add.graphics(); g.fillGradientStyle(0x7cbc4a, 0x7cbc4a, 0x4a9a36, 0x4a9a36, 1).fillRect(0, oy + ih - 4, iw, H - oy - ih + 4);
      this.cameras.main.setBounds(0, 0, iw, H);
    }
    this.add.image(0, oy, 'vale').setOrigin(0).setScale(s);
    this.mundo = { s, oy, iw };
    const fr = (x: number, y: number) => new Phaser.Math.Vector2((x / 100) * iw, oy + (y / 100) * ih);
    const pts = [fr(27, 76), fr(31, 64), fr(45, 58), fr(55, 56), fr(63, 55), fr(56, 47), fr(54, 42), fr(55, 36), fr(60, 32), fr(70, 31), fr(80, 30)];
    this.trilha = new Phaser.Curves.Spline(pts);
    const idxNo = [0, 4, 6, 8, 10];
    this.tNos = idxNo.map((i) => i / (pts.length - 1));
    this.locais = [fr(45, 72), fr(72, 52), fr(45, 44), fr(62, 26), fr(85, 22)];
    // trilha luminosa sobre o caminho de pedras
    this.luz = this.add.graphics().setDepth(21).setBlendMode(Phaser.BlendModes.ADD);
    this.desenharLuz();
    // locais
    const sv = G.save;
    const proxima = sv.proxima();
    FASES.forEach((fase, i) => {
      const p = this.locais[i];
      const c = this.add.container(p.x, p.y).setDepth(100 + p.y);
      const glow = this.add.image(0, 0, 'brilho').setScale(3.4 * this.mundo.s).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
      c.add(glow);
      const feita = sv.dados.concluidas.includes(fase);
      const liberada = sv.liberada(fase);
      if (feita) c.add(this.add.image(60 * this.mundo.s, -50 * this.mundo.s, 'polen').setScale(2.2));
      if (!liberada) c.add(this.add.circle(0, 0, 70 * this.mundo.s, 0x2a3a5a, 0.18));
      if (fase === proxima) this.tweens.add({ targets: glow, alpha: { from: 0.35, to: 0.9 }, duration: 800, yoyo: true, repeat: -1 });
      else if (feita) glow.setAlpha(0.3);
      c.setData('fase', fase);
      this.nos.push(c);
      this.alvos.add(`local-${fase}`, c, () => this.tocarLocal(fase, i), 120);
    });
    // turma pequena caminhando no mapa
    if (posicaoMapa === 0 && sv.dados.concluidas.length) posicaoMapa = this.tNos[Math.min(4, sv.dados.concluidas.length - 1)];
    const p0 = this.trilha.getPoint(posicaoMapa);
    const e = retrato ? 0.42 : 0.3;
    this.grupo = [new Crianca(this, p0.x - 50, p0.y, 'gigi', e), new Crianca(this, p0.x, p0.y + 8, 'joaquim', e), new Crianca(this, p0.x + 46, p0.y + 4, 'tel', e)];
    this.grupo.forEach((c) => c.setDepth(5000));
    this.bibi = new Bibi(this, p0.x, p0.y - 200, retrato ? 0.5 : 0.4).setDepth(5100);
    // Em retrato a câmera mostra o próximo destino; só acompanha a turma enquanto ela caminha.
    const alvoX = this.locais[FASES.indexOf(proxima ?? 'festa')].x;
    if (retrato) this.cameras.main.centerOn(this.quadro(alvoX), H / 2);
    // chão: caminhar até o ponto seguro mais próximo
    const chao = this.add.zone(0, 0, iw, H).setOrigin(0).setInteractive();
    chao.on('pointerdown', (p: Phaser.Input.Pointer) => { if (!this.alvos.bloqueado) this.caminhar(this.tMaisProximo(p.worldX, p.worldY)); });
    this.hud();
    this.falaPista = 'mapa-chegada';
    audio.desbloquear();
    if (dados?.revelar && !G.movimentoReduzido) {
      const cam = this.cameras.main;
      cam.setZoom(2.2).centerOn(p0.x, p0.y);
      this.alvos.bloqueado = true;
      this.time.delayedCall(2600, () => { if (this.alvos.bloqueado && !this.andando) { cam.setZoom(1); this.alvos.bloqueado = false; } }); // garantia
      const dz = 2200 / fator();
      cam.zoomTo(1, dz, 'Sine.easeInOut'); cam.pan(retrato ? this.quadro(alvoX) : W / 2, H / 2, dz, 'Sine.easeInOut', false, (_c, prog) => { if (prog >= 1) { this.alvos.bloqueado = false; void this.dizer('mapa-chegada'); this.mostrarProximo(); } });
    } else if (dados?.revelar) { void this.dizer('mapa-chegada'); this.mostrarProximo(); }
  }

  /** Centro da câmera em retrato: mostra o destino inteiro e nunca deixa outro local cortado na borda. */
  private quadro(alvoX: number): number {
    const W = this.W, m = 130, iw = this.mundo.iw;
    const clamp = (c: number) => Math.max(W / 2, Math.min(iw - W / 2, c));
    for (let d = 0; d <= 400; d += 10) {
      for (const sinal of [1, -1]) {
        const c = clamp(alvoX + d * sinal), esq = c - W / 2;
        const vx = (x: number) => x - esq;
        if (vx(alvoX) < m || vx(alvoX) > W - m) continue;
        if (this.locais.every((l) => { const x = vx(l.x); return x < -m || x > W + m || (x >= m && x <= W - m); })) return c;
      }
    }
    return clamp(alvoX);
  }

  private desenharLuz() {
    const s = G.save; const feitas = s.dados.concluidas.length;
    const ate = this.tNos[Math.min(feitas, 4)];
    const pts = this.trilha.getPoints(160).filter((_p, i) => i / 160 <= ate + 1e-6);
    this.luz.clear().lineStyle(34 * this.mundo.s, 0xffd45a, 0.35).strokePoints(pts).lineStyle(12 * this.mundo.s, 0xfff6c0, 0.9).strokePoints(pts);
  }

  private tMaisProximo(x: number, y: number): number {
    let best = 0, bd = Infinity;
    for (let i = 0; i <= 200; i++) { const t = i / 200; const p = this.trilha.getPoint(t); const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = t; } }
    return best;
  }

  /** Caminha pela trilha (os pés seguem o caminho), não atravessa o gramado. */
  private caminhar(t: number, aoChegar?: () => void) {
    if (this.andando) return;
    this.agiu();
    this.andando = true;
    if (this.retrato) this.cameras.main.startFollow(this.grupo[1], true, 0.08, 0);
    const t0 = posicaoMapa; const passos = Math.max(1, Math.round(Math.abs(t - t0) * 40));
    const seguir = (k: number) => {
      if (k > passos) { this.andando = false; this.cameras.main.stopFollow(); posicaoMapa = t; this.grupo.forEach((c) => c.parar()); aoChegar?.(); return; }
      const p = this.trilha.getPoint(t0 + ((t - t0) * k) / passos);
      let feitos = 0;
      this.grupo.forEach((c, i) => c.andar(p.x + (i - 1) * 48, p.y + (i === 1 ? 8 : 4), () => { if (++feitos === 3) seguir(k + 1); }, 520));
      this.bibi?.voar(p.x + 30, p.y - 220, undefined, 400);
      if (k % 3 === 0) audio.efeito('passo');
    };
    seguir(1);
  }

  private tocarLocal(fase: FaseId, i: number) {
    const s = G.save;
    const no = this.nos[i];
    this.pulsar(no, 1.08);
    if (!s.liberada(fase)) { this.mostrarProximo(); return; }
    this.alvos.bloqueado = true;
    narrador.cancelar();
    this.caminhar(this.tNos[i], () => { this.alvos.bloqueado = false; this.ir(CENA[fase], { livre: s.dados.concluidas.includes(fase) }); });
  }

  /** Local futuro: Bibi voa rumo à próxima ação. */
  private mostrarProximo() {
    const prox = G.save.proxima(); if (!prox) return;
    const i = FASES.indexOf(prox); const p = this.locais[i];
    this.bibi?.voar(p.x, p.y - 150, () => this.bibi?.piscar());
    if (this.retrato && !this.andando) this.cameras.main.pan(this.quadro(p.x), this.H / 2, 700 / fator(), 'Sine.easeInOut');
    if (prox === 'festa') void this.dizer('mapa-castelo', p);
  }

  alvoCerto(): string | null { const p = G.save.proxima(); return this.andando || this.alvos.bloqueado ? null : `local-${p ?? 'festa'}`; }

  alvoAjuda(): PontoAjuda | null {
    const prox = G.save.proxima(); if (!prox) return null;
    const p = this.locais[FASES.indexOf(prox)];
    return { x: p.x, y: p.y };
  }
}
