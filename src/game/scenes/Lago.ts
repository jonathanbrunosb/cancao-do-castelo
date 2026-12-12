import Phaser from 'phaser';
import { audio } from '../../audio/motor';
import { NOTA_AGUA } from '../../audio/composicao';
import { Contador } from '../../state/regras';
import * as P from '../art/pintura';
import { G } from '../global';
import { CenaBase, type PontoAjuda } from './CenaBase';

interface Filhote { id: string; img: Phaser.GameObjects.Image; folha: Phaser.GameObjects.Image | null; achado: boolean; comLirio: boolean; destino: { x: number; y: number } }
interface Lirio { id: string; img: Phaser.GameObjects.Image; casa: { x: number; y: number }; usado: boolean }

/** Fase 3 – Lago dos Patinhos (Theo • contagem um a um). */
export class Lago extends CenaBase {
  constructor() { super('Lago'); }
  private filhotes: Filhote[] = [];
  private lirios: Lirio[] = [];
  private bolhas: Phaser.GameObjects.Image[] = [];
  private contador!: Contador;
  private mae!: Phaser.GameObjects.Image;
  private faseLirios = false;
  private lirioSel: Lirio | null = null;
  private terminou = false;

  create() {
    this.base();
    this.input.dragDistanceThreshold = 16; // um toque não vira arrasto
    this.filhotes = []; this.lirios = []; this.bolhas = []; this.faseLirios = false; this.lirioSel = null; this.terminou = false;
    const { W, H, retrato } = this;
    this.add.image(0, 0, P.ceu(this, W, H)).setOrigin(0);
    this.add.image(0, 0, P.colinas(this, W, H)).setOrigin(0);
    const gy = H * (retrato ? 0.3 : 0.42);
    this.add.image(0, gy, P.gramado(this, W, H - gy)).setOrigin(0);
    const lx = retrato ? W * 0.5 : W * 0.62, ly = retrato ? H * 0.72 : H * 0.7;
    const lw = retrato ? W * 0.98 : W * 0.72, lh = retrato ? H * 0.46 : H * 0.56;
    this.add.image(lx, ly, P.agua(this, Math.round(lw), Math.round(lh)));
    for (let i = 0; i < 4; i++) this.add.image(lx + (i - 1.5) * lw * 0.28, ly - lh * 0.5, P.arbusto(this, `arb-l${i}`, i % 2 === 0)).setScale(0.55).setOrigin(0.5, 0.9);
    const cfg = this.cfg.lago;
    const n = cfg.filhotes;
    this.contador = new Contador();
    // mãe pata e bolhas de contagem
    this.mae = this.add.image(lx + lw * (retrato ? 0.28 : 0.34), ly - lh * 0.22, 'patinho').setScale(retrato ? 0.75 : 0.65).setDepth(1500).setFlipX(true);
    this.tweens.add({ targets: this.mae, y: this.mae.y - 8, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    P.bolha(this, true); P.bolha(this, false);
    for (let i = 0; i < n; i++) this.bolhas.push(this.add.image(this.mae.x - (n - 1) * 45 + i * 90, this.mae.y - 170, 'bolha-vazia').setDepth(1600).setScale(retrato ? 1.1 : 1));
    // filhotes (e folhas)
    const salvo = this.objetivo<{ achados: string[]; lirios: string[] }>('lago');
    const nFolhas = cfg.escondidos ? n + 1 : 0;
    const posicoes: { x: number; y: number }[] = [];
    const cols = retrato ? 3 : Math.max(3, Math.ceil(Math.max(n, nFolhas) / 2));
    const total = Math.max(n, nFolhas);
    for (let i = 0; i < total; i++) {
      const c = i % cols, r = Math.floor(i / cols);
      posicoes.push(retrato
        ? { x: lx - lw * 0.36 + (c + (r % 2) * 0.5) * (lw * 0.62 / Math.max(1, cols - 0.5)), y: ly + lh * 0.08 + r * lh * 0.22 }
        : { x: lx - lw * 0.4 + (c + (r % 2) * 0.5) * (lw * 0.44 / Math.max(1, cols - 0.5)), y: ly - lh * 0.14 + r * lh * 0.32 });
    }
    const ordemFolhas = [...posicoes.keys()];
    const vazio = nFolhas ? (n * 7 + 3) % nFolhas : -1; // folha sem filhote (exploração)
    let k = 0;
    ordemFolhas.forEach((pi) => {
      const p = posicoes[pi];
      if (cfg.escondidos && pi === vazio) {
        const fl = this.add.image(p.x, p.y, 'vitoria-regia').setScale(retrato ? 0.72 : 0.62).setDepth(1200 + p.y);
        this.alvos.add(`folha-vazia`, fl, () => { this.agiu(); this.ondinha(fl.x, fl.y); this.tweens.add({ targets: fl, rotation: 0.15, duration: 150, yoyo: true }); audio.efeito('folha'); }, 110);
        return;
      }
      if (k >= n) return;
      const id = `filhote-${k}`;
      const img = this.add.image(p.x, p.y - 20, 'patinho').setScale(retrato ? 0.42 : 0.36).setDepth(1100 + p.y);
      const esp = 150;
      const destino = retrato ? { x: this.mae.x - 150 - k * 150, y: this.mae.y + 90 } : { x: this.mae.x - (k % 3) * esp, y: this.mae.y + 130 + Math.floor(k / 3) * 140 };
      const f: Filhote = { id, img, folha: null, achado: false, comLirio: false, destino };
      if (cfg.escondidos) {
        f.folha = this.add.image(p.x, p.y, 'vitoria-regia').setScale(retrato ? 0.72 : 0.62).setDepth(1200 + p.y);
        img.setVisible(false);
        this.alvos.add(`folha-${k}`, f.folha, () => this.tocarFilhote(f), 110);
      } else {
        this.tweens.add({ targets: img, y: img.y - 10, duration: 900 + k * 150, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      }
      this.alvos.add(id, img, () => this.tocarFilhote(f), 70);
      if (cfg.escondidos) this.alvos.ativar(id, false);
      this.filhotes.push(f);
      k++;
    });
    this.criarTurma(undefined, retrato ? [{ x: W * 0.18, y: H * 0.4 }, { x: W * 0.45, y: H * 0.41 }, { x: W * 0.72, y: H * 0.42 }] : [{ x: W * 0.08, y: H * 0.78 }, { x: W * 0.17, y: H * 0.82 }, { x: W * 0.25, y: H * 0.86 }]);
    this.hud();
    // restaurar
    salvo?.achados?.forEach((id) => { const f = this.filhotes.find((x) => x.id === id); if (f) this.achar(f, false); });
    this.falaPista = cfg.escondidos ? 'lago-1' : 'lago-visivel';
    if (this.contador.total >= n) this.iniciarLirios(salvo?.lirios ?? []);
    else void this.dizer(this.falaPista);
  }

  private ondinha(x: number, y: number) {
    audio.efeito('ondinha');
    for (let i = 0; i < 2; i++) {
      const o = this.add.ellipse(x, y + 20, 60, 18).setStrokeStyle(4, 0xffffff, 0.8).setDepth(1300);
      this.tweens.add({ targets: o, scaleX: 3, scaleY: 3, alpha: 0, duration: 700, delay: i * 180, onComplete: () => o.destroy() });
    }
  }

  private tocarFilhote(f: Filhote) {
    this.agiu();
    if (this.faseLirios) { this.darLirio(f); return; }
    if (f.achado) { this.ondinha(f.img.x, f.img.y); return; } // sem contar em dobro
    this.achar(f, true);
  }

  private achar(f: Filhote, falar: boolean) {
    const total = this.contador.contar(f.id);
    if (total === null) return;
    f.achado = true;
    if (f.folha) { const fl = f.folha; this.alvos.ativar(`folha-${f.id.split('-')[1]}`, false); this.tweens.add({ targets: fl, x: fl.x + 140, rotation: 0.5, alpha: 0.5, scale: fl.scale * 0.8, duration: falar ? 500 : 0 }); audio.efeito('folha'); }
    f.img.setVisible(true);
    this.tweens.killTweensOf(f.img);
    // O alvo do filhote só volta quando ele chega perto da mãe: nadando, ele cruza outros alvos.
    this.alvos.ativar(f.id, false);
    this.tweens.add({ targets: f.img, x: f.destino.x, y: f.destino.y, duration: falar ? 1400 : 0, ease: 'Sine.inOut', delay: falar ? 300 : 0, onComplete: () => this.alvos.ativar(f.id, true) });
    const b = this.bolhas[total - 1];
    if (b) { b.setTexture('bolha-cheia'); if (falar) this.tweens.add({ targets: b, scale: b.scale * 1.3, duration: 200, yoyo: true }); }
    if (falar) {
      this.ajuda.acerto(this.agora);
      audio.resposta('agua', NOTA_AGUA[(total - 1) % 5], 0.8);
      audio.efeito('quá');
      void this.dizer(`conta-${total}`);
      this.turma[2]?.gesto('imitar-pato');
      this.objetivo('lago', { achados: this.contador.ids, lirios: [] });
    }
    if (this.contador.total >= this.filhotes.length && falar) this.time.delayedCall(1600, () => (this.cfg.lago.lirios ? this.iniciarLirios([]) : void this.concluir()));
  }

  // ---- nível inventor: um lírio por filhote ----
  private iniciarLirios(dados: string[]) {
    if (!this.cfg.lago.lirios) { void this.concluir(); return; }
    this.faseLirios = true;
    this.falaPista = 'lago-lirios';
    const { W, H, retrato } = this;
    this.filhotes.forEach((f) => { f.img.setPosition(f.destino.x, f.destino.y); this.alvos.ativar(f.id, true); });
    this.filhotes.forEach((_f, i) => {
      const casa = retrato ? { x: W * (0.12 + i * 0.19), y: H * 0.95 } : { x: W * 0.06 + i * 0.075 * W, y: H * 0.62 + (i % 2) * 60 };
      const img = this.add.image(casa.x, casa.y, P.lirio(this)).setDepth(2500).setScale(retrato ? 1.25 : 1.1);
      const l: Lirio = { id: `lirio-${i}`, img, casa, usado: false };
      this.lirios.push(l);
      this.alvos.add(l.id, img, () => { this.agiu(); this.lirioSel = l.usado ? null : l; this.tweens.add({ targets: img, scale: img.scale * 1.15, duration: 120, yoyo: true }); }, 80);
      this.input.setDraggable(img);
      img.on('drag', (_p: unknown, x: number, y: number) => { if (!l.usado) img.setPosition(x, y); });
      img.on('dragend', () => this.soltarLirio(l));
    });
    dados.forEach((id) => { const f = this.filhotes.find((x) => x.id === id); const l = this.lirios.find((x) => !x.usado); if (f && l) this.colocarLirio(l, f, false); });
    if (this.filhotes.every((f) => f.comLirio)) { void this.concluir(); return; }
    void this.dizer('lago-lirios');
  }

  private darLirio(f: Filhote) {
    if (f.comLirio) { this.ondinha(f.img.x, f.img.y); return; }
    const l = this.lirioSel ?? (this.ajuda.simplificado ? this.lirios.find((x) => !x.usado) : null);
    if (!l) { this.tweens.add({ targets: f.img, y: f.img.y - 16, duration: 150, yoyo: true }); this.lirios.filter((x) => !x.usado).forEach((x) => this.tweens.add({ targets: x.img, scale: x.img.scale * 1.12, duration: 150, yoyo: true })); if (this.ajuda.falha(this.agora)) this.ajuda.tolerancia = 2; return; }
    this.colocarLirio(l, f, true);
  }

  private soltarLirio(l: Lirio) {
    if (l.usado) return;
    // Encaixe automático no filhote livre mais próximo.
    const tol = 220 * this.ajuda.tolerancia;
    const alvo = this.filhotes.filter((f) => !f.comLirio).map((f) => ({ f, d: Phaser.Math.Distance.Between(l.img.x, l.img.y, f.img.x, f.img.y) })).sort((a, b) => a.d - b.d)[0];
    if (alvo && alvo.d < tol) this.colocarLirio(l, alvo.f, true);
    else this.tweens.add({ targets: l.img, x: l.casa.x, y: l.casa.y, duration: 400 });
  }

  private colocarLirio(l: Lirio, f: Filhote, som: boolean) {
    l.usado = true; f.comLirio = true; this.lirioSel = null;
    this.alvos.ativar(l.id, false);
    this.tweens.add({ targets: l.img, x: f.img.x + 10, y: f.img.y + 50, scale: 0.8, duration: som ? 400 : 0, ease: 'Back.out' });
    l.img.setDepth(f.img.depth - 1);
    if (som) {
      this.ajuda.acerto(this.agora);
      audio.resposta('agua', NOTA_AGUA[this.lirios.filter((x) => x.usado).length % 5], 0.7);
      this.objetivo('lago', { achados: this.contador.ids, lirios: this.filhotes.filter((x) => x.comLirio).map((x) => x.id) });
      if (this.filhotes.every((x) => x.comLirio)) this.time.delayedCall(700, () => void this.concluir());
    }
  }

  alvoCerto(): string | null {
    if (this.terminou || this.alvos.bloqueado) return null;
    if (this.faseLirios) {
      if (!this.lirioSel) return this.lirios.find((x) => !x.usado)?.id ?? null;
      return this.filhotes.find((x) => !x.comLirio)?.id ?? null;
    }
    const f = this.filhotes.find((x) => !x.achado); if (!f) return null;
    return f.folha ? `folha-${f.id.split('-')[1]}` : f.id;
  }

  alvoAjuda(): PontoAjuda | null {
    if (this.faseLirios) {
      const l = this.lirios.find((x) => !x.usado), f = this.filhotes.find((x) => !x.comLirio);
      return l && f ? { x: l.img.x, y: l.img.y, arrastarAte: { x: f.img.x, y: f.img.y } } : null;
    }
    const f = this.filhotes.find((x) => !x.achado); if (!f) return null;
    const o = f.folha ?? f.img;
    return { x: o.x, y: o.y };
  }

  private async concluir() {
    if (this.terminou) return;
    this.terminou = true; this.alvos.bloqueado = true;
    // Um quá por filhote, depois a família nada até o bosque.
    for (const f of this.filhotes) {
      audio.efeito('quá');
      this.tweens.add({ targets: f.img, y: f.img.y - 24, duration: 140, yoyo: true });
      await this.esperar(380);
    }
    this.turma.forEach((c) => c.festejar());
    await this.dizer('lago-fim');
    [this.mae, ...this.filhotes.map((f) => f.img)].forEach((o, i) => this.tweens.add({ targets: o, x: this.W + 200, duration: 2200, delay: i * 120, ease: 'Sine.in' }));
    await this.esperar(1200);
    G.save.concluir('lago', { patinhos: this.filhotes.length });
    G.save.dados.fase = 'mapa'; G.save.salvar();
    this.ir('Mapa');
  }
}
