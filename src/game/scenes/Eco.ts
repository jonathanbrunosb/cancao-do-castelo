import Phaser from 'phaser';
import { audio } from '../../audio/motor';
import { NOTA_COGUMELO } from '../../audio/composicao';
import { Sequencia, sequenciaDeterministica } from '../../state/regras';
import { Bibi } from '../actors/atores';
import * as P from '../art/pintura';
import { G } from '../global';
import { CenaBase, type PontoAjuda } from './CenaBase';

/** Fase 4 – Bosque do Eco (Joaquim e Gigi • memória e sequência). */
export class Eco extends CenaBase {
  constructor() { super('Eco'); }
  private cogumelos: Phaser.GameObjects.Image[] = [];
  private luzes: Phaser.GameObjects.Image[] = [];
  private rodada = 0;
  private seq: Sequencia | null = null;
  private ouvindo = false;
  private livre = false;
  private livres: number[] = [];
  private aprendido: number[] = [];
  private portao!: Phaser.GameObjects.Graphics;
  private luzPortao!: Phaser.GameObjects.Image;
  private terminou = false;
  private avisouErro = false;

  create() {
    this.base();
    this.cogumelos = []; this.luzes = []; this.seq = null; this.ouvindo = false; this.livre = false; this.livres = []; this.terminou = false; this.avisouErro = false;
    const { W, H, retrato } = this;
    const ceu = this.add.graphics();
    ceu.fillGradientStyle(0x6fa0c8, 0x6fa0c8, 0xf2c48a, 0xf2c48a, 1).fillRect(0, 0, W, H);
    const gy = H * (retrato ? 0.36 : 0.5);
    for (let i = 0; i < 7; i++) this.add.image(W * (i / 6), gy + 40, P.arvore(this)).setOrigin(0.5, 1).setScale(0.8 + (i % 3) * 0.15).setTint(0xd8e8c8).setAlpha(0.9);
    this.add.image(0, gy, P.gramado(this, W, H - gy)).setOrigin(0).setTint(0xcfe0b0);
    // portão que os cogumelos iluminam
    const px = retrato ? W * 0.5 : W * 0.78, py = gy + 10;
    this.luzPortao = this.add.image(px, py - 120, 'brilho').setScale(5).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
    this.portao = this.add.graphics();
    this.portao.lineStyle(16, 0x8a6a4a).beginPath().arc(px, py - 120, 110, Math.PI, 0).strokePath();
    this.portao.lineStyle(16, 0x8a6a4a).lineBetween(px - 110, py - 120, px - 110, py + 10).lineBetween(px + 110, py - 120, px + 110, py + 10);
    // cogumelos: alto = grave, médio, baixo = agudo
    const escalas = [1.0, 0.8, 0.62];
    const arte = ['cogumelo-roxo', 'cogumelo-vermelho', 'cogumelo-azul'];
    const xs = retrato ? [0.2, 0.5, 0.8] : [0.42, 0.6, 0.78];
    [0, 1, 2].forEach((i) => {
      const x = W * xs[i], y = retrato ? H * 0.9 : H * 0.92;
      this.add.image(x, y, P.sombraContato(this)).setScale(1.1, 1.2);
      const c = this.add.image(x, y, arte[i]).setOrigin(0.5, 0.97).setScale(escalas[i] * (retrato ? 1.05 : 0.95)).setDepth(1000 + y);
      const luz = this.add.image(x, y - c.displayHeight * 0.55, 'brilho').setScale(c.displayWidth / 40).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD).setDepth(999 + y);
      this.cogumelos.push(c); this.luzes.push(luz);
      this.alvos.add(`cogumelo-${i}`, c, () => this.tocar(i, true), 140);
      this.alvos.centrarEm(`cogumelo-${i}`, 0, -170);
    });
    this.criarTurma(undefined, retrato ? [{ x: W * 0.2, y: H * 0.5 }, { x: W * 0.48, y: H * 0.51 }, { x: W * 0.75, y: H * 0.52 }] : [{ x: W * 0.09, y: H * 0.86 }, { x: W * 0.18, y: H * 0.9 }, { x: W * 0.27, y: H * 0.93 }]);
    this.bibi = new Bibi(this, retrato ? W * 0.5 : W * 0.6, retrato ? H * 0.6 : H * 0.42, retrato ? 0.8 : 0.65).setDepth(5000);
    this.alvos.add('bibi', this.bibi, () => this.ouvirDeNovo(), 110);
    this.hud();
    this.falaPista = 'bosque-1';
    const salvo = this.objetivo<{ rodada: number; aprendido: number[] }>('bosque');
    this.rodada = Math.min(salvo?.rodada ?? 0, this.cfg.bosque.rodadas.length);
    this.aprendido = salvo?.aprendido ?? [];
    void this.iniciarRodada(true);
  }

  private alvoRodada(): number[] {
    const tam = this.cfg.bosque.rodadas[this.rodada];
    return sequenciaDeterministica(tam, this.rodada + 1 + G.save.dados.ajuda * 10);
  }

  /** Cogumelo acende, se curva e soa. */
  private tocar(i: number, crianca: boolean) {
    const c = this.cogumelos[i];
    // acende, se curva e comprime
    this.tweens.add({ targets: this.luzes[i], alpha: { from: 1, to: 0 }, duration: 500 });
    c.setTint(0xfff6c0); this.time.delayedCall(300, () => c.clearTint());
    const s0 = c.scaleX;
    this.tweens.add({ targets: c, scaleY: s0 * 0.8, scaleX: s0 * 1.08, duration: 110, yoyo: true, ease: 'Quad.out', onComplete: () => c.setScale(s0) });
    audio.resposta('cogumelo', NOTA_COGUMELO[i] + 12, 0.9);
    if (!crianca) return;
    this.agiu();
    if (this.ouvindo || this.terminou) return;
    if (this.livre) { this.livres.push(i); if (this.livres.length > 8) this.livres.shift(); if (this.livres.length >= 4) this.time.delayedCall(800, () => void this.concluir()); return; }
    if (!this.seq) return;
    const r = this.seq.tocar(i);
    if (r === 'erro') {
      // Mantém o trecho acertado e repete devagar só o próximo gesto.
      if (this.ajuda.falha(this.agora)) this.avisouErro = false;
      void this.mostrar([this.seq.esperado], 900, !this.avisouErro);
      this.avisouErro = true;
    } else if (r === 'completo') {
      this.ajuda.acerto(this.agora);
      this.aprendido = this.seq.alvo;
      this.rodada++;
      this.objetivo('bosque', { rodada: this.rodada, aprendido: this.aprendido });
      this.turma[this.rodada % 2 ? 1 : 0]?.festejar();
      this.time.delayedCall(900, () => void this.iniciarRodada(false));
    } else this.ajuda.acerto(this.agora);
  }

  private async mostrar(notas: number[], ms: number, falar = false) {
    this.ouvindo = true;
    if (falar) await this.dizer('bosque-de-novo');
    for (const n of notas) {
      const c = this.cogumelos[n];
      this.bibi?.voar(c.x, c.y - c.displayHeight - 60, undefined, ms * 0.6);
      await this.esperar(ms * 0.6);
      this.tocar(n, false);
      await this.esperar(ms * 0.5);
    }
    this.ouvindo = false;
    this.agiu();
  }

  private ouvirDeNovo() {
    this.agiu();
    this.bibi?.piscar();
    if (this.ouvindo || this.livre || !this.seq) return;
    void this.mostrar(this.seq.alvo.slice(this.seq.pos), 1000);
  }

  private async iniciarRodada(primeira: boolean) {
    if (this.rodada >= this.cfg.bosque.rodadas.length) { await this.improviso(); return; }
    this.seq = new Sequencia(this.alvoRodada());
    if (primeira) { this.ouvindo = true; await this.dizer('bosque-1'); }
    await this.mostrar(this.seq.alvo, 850);
  }

  private async improviso() {
    this.livre = true; this.seq = null;
    this.falaPista = 'bosque-livre';
    await this.dizer('bosque-livre');
    // Sem relógio visível: se a criança não improvisar, guarda o padrão aprendido.
    this.time.delayedCall(12000, () => void this.concluir());
  }

  modoLivre(): boolean { return this.livre && !this.terminou; }

  alvoCerto(): string | null {
    if (this.terminou || this.ouvindo || this.alvos.bloqueado) return null;
    if (this.livre) return `cogumelo-${(this.livres.length * 2) % 3}`;
    return this.seq ? `cogumelo-${this.seq.esperado}` : null;
  }

  alvoAjuda(): PontoAjuda | null {
    const i = this.seq ? this.seq.esperado : this.livre ? 1 : -1;
    const c = this.cogumelos[i]; if (!c) return null;
    return { x: c.x, y: c.y - c.displayHeight * 0.6 };
  }

  private async concluir() {
    if (this.terminou) return;
    this.terminou = true; this.alvos.bloqueado = true;
    const eco = this.livres.length >= 4 ? this.livres.slice(-4) : this.aprendido.length ? this.aprendido : [0, 1, 2];
    this.tweens.add({ targets: this.luzPortao, alpha: 0.9, duration: 1200 });
    this.cogumelos.forEach((_c, i) => this.time.delayedCall(i * 250, () => this.tocar(i, false)));
    await this.dizer('bosque-fim');
    G.save.concluir('bosque', { eco });
    G.save.dados.fase = 'mapa'; G.save.salvar();
    this.ir('Mapa');
  }
}
