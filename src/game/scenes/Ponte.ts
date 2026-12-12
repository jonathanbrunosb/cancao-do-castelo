import Phaser from 'phaser';
import { audio } from '../../audio/motor';
import { NOTA_FORMA } from '../../audio/composicao';
import type { Forma } from '../../content/dificuldade';
import { destinoAutomatico, encaixa } from '../../state/regras';
import * as P from '../art/pintura';
import { G } from '../global';
import { CenaBase, type PontoAjuda } from './CenaBase';

interface Vaga { forma: Forma; x: number; y: number; img: Phaser.GameObjects.Image; tabua: Phaser.GameObjects.Image; cheia: boolean; preenchida: boolean; contorno: boolean }
interface Peca { id: string; forma: Forma; img: Phaser.GameObjects.Image; casa: { x: number; y: number }; usada: boolean; boia?: Phaser.Tweens.Tween }

/** Fase 2 – Ponte do Toc-Toc (Joaquim • formas e espaço). */
export class Ponte extends CenaBase {
  constructor() { super('Ponte'); }
  private vagas: Vaga[] = [];
  private pecas: Peca[] = [];
  private selecionada: Peca | null = null;
  private ordem: Forma[] = [];
  private terminou = false;

  create() {
    this.base();
    this.input.dragDistanceThreshold = 16; // um toque não vira arrasto
    this.vagas = []; this.pecas = []; this.selecionada = null; this.ordem = []; this.terminou = false;
    const { W, H, retrato } = this;
    this.add.image(0, 0, P.ceu(this, W, H)).setOrigin(0);
    this.add.image(0, 0, P.colinas(this, W, H)).setOrigin(0);
    const gy = H * (retrato ? 0.35 : 0.45);
    this.add.image(0, gy, P.gramado(this, W, H - gy)).setOrigin(0);
    // rio
    const rioY = retrato ? H * 0.5 : H * 0.6, rioH = retrato ? H * 0.5 : H * 0.4;
    const rio = this.add.graphics();
    rio.fillGradientStyle(0x7fe6ff, 0x7fe6ff, 0x1f8fb8, 0x1f8fb8, 1).fillRect(0, rioY, W, rioH);
    for (let i = 0; i < 14; i++) { const o = this.add.ellipse((i * 211) % W, rioY + 40 + ((i * 97) % (rioH - 60)), 120, 14, 0xffffff, 0.25); this.tweens.add({ targets: o, x: o.x + 80, alpha: 0.05, duration: 2400 + i * 90, yoyo: true, repeat: -1 }); }
    this.add.rectangle(0, rioY - 10, W, 24, 0xc9b89a).setOrigin(0);
    // ponte
    const cfg = this.cfg.ponte;
    const padrao = cfg.padrao;
    const formasVagas: Forma[] = padrao ?? (cfg.pecas.length === 1 ? ['circulo'] : ['triangulo', 'circulo', 'quadrado']);
    const n = formasVagas.length;
    const x0 = retrato ? W * 0.12 : W * 0.3, x1 = retrato ? W * 0.88 : W * 0.94;
    const py = retrato ? H * 0.56 : H * 0.6;
    const larg = (x1 - x0) / n;
    const corrimao = this.add.graphics().setDepth(900);
    corrimao.fillStyle(0x8a5428).fillRoundedRect(x0 - 20, py - 150, x1 - x0 + 40, 22, 10);
    for (let i = 0; i <= n; i++) corrimao.fillRoundedRect(x0 + i * larg - 10, py - 150, 20, 120, 8);
    const salvo = this.objetivo<{ ordem: Forma[]; cheias: number[] }>('ponte');
    this.texturaVazia();
    formasVagas.forEach((f, i) => {
      const x = x0 + larg * (i + 0.5);
      const tab = this.add.image(x, py, P.tabua(this, Math.round(larg - 8))).setDisplaySize(larg - 8, retrato ? 200 : 180).setDepth(1000);
      const preenchida = !!padrao && i < 3; // no padrão, as três primeiras já estão no lugar
      const contorno = !padrao || preenchida;
      const img = this.add.image(x, py, contorno ? P.cavidade(this, f) : 'cav-vazia').setScale(Math.min(larg, 260) / 260).setDepth(1001);
      const v: Vaga = { forma: f, x, y: py, img, tabua: tab, cheia: false, preenchida, contorno };
      this.vagas.push(v);
      if (preenchida) { this.add.image(x, py, P.peca(this, f)).setScale(img.scale).setDepth(1002); v.cheia = true; }
      else this.alvos.add(`vaga-${i}`, img, () => this.tocarVaga(v), Math.min(larg, 220) / 2);
    });
    // peças boiando perto da margem
    const formasPecas: Forma[] = padrao ? ['triangulo', 'circulo', 'quadrado'] : cfg.pecas;
    const baseY = retrato ? H * 0.86 : H * 0.88;
    formasPecas.forEach((f, i) => {
      const x = retrato ? W * (0.2 + i * 0.3) : W * (0.36 + i * 0.16);
      const img = this.add.image(x, baseY, P.peca(this, f)).setScale(retrato ? 1.05 : 0.95).setDepth(2000);
      const pc: Peca = { id: `peca-${f}-${i}`, forma: f, img, casa: { x, y: baseY }, usada: false };
      pc.boia = this.tweens.add({ targets: img, y: baseY - 12, rotation: { from: -0.06, to: 0.06 }, duration: 1300 + i * 200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.pecas.push(pc);
      this.alvos.add(pc.id, img, () => this.tocarPeca(pc), 100);
      this.input.setDraggable(img);
      img.on('dragstart', () => { if (!this.alvos.bloqueado && !pc.usada) { pc.boia?.pause(); this.selecionar(pc); } });
      img.on('drag', (_p: unknown, x: number, y: number) => { if (!pc.usada && !this.alvos.bloqueado) img.setPosition(x, y); });
      img.on('dragend', () => this.soltar(pc));
    });
    this.criarTurma(undefined, retrato ? [{ x: W * 0.18, y: H * 0.42 }, { x: W * 0.45, y: H * 0.43 }, { x: W * 0.72, y: H * 0.44 }] : [{ x: W * 0.07, y: H * 0.62 }, { x: W * 0.15, y: H * 0.64 }, { x: W * 0.22, y: H * 0.66 }]);
    this.hud();
    // restaurar progresso parcial
    if (salvo?.cheias?.length) {
      salvo.cheias.forEach((vi, k) => {
        const v = this.vagas[vi]; const pc = this.pecas.find((p) => !p.usada && p.forma === v?.forma);
        if (v && pc) { this.fixar(pc, v, false); this.ordem.push(salvo.ordem[k] ?? v.forma); }
      });
    }
    this.falaPista = padrao ? 'ponte-padrao' : 'ponte-1';
    if (this.vagasLivres().length) void this.dizer(this.falaPista, this.vagasLivres()[0]); else void this.concluir();
  }

  private texturaVazia() {
    P.tex(this, 'cav-vazia', 200, 200, (c) => { c.beginPath(); c.arc(100, 100, 82, 0, Math.PI * 2); c.fillStyle = 'rgba(60,30,10,0.55)'; c.fill(); c.font = 'bold 110px system-ui'; c.fillStyle = 'rgba(255,246,216,0.9)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 100, 106); });
  }

  private vagasLivres() { return this.vagas.filter((v) => !v.cheia); }

  /** Próxima vaga a preencher (no padrão, a ordem importa: completa da esquerda para a direita). */
  private proximaVaga(): Vaga | undefined { return this.vagasLivres()[0]; }

  private selecionar(pc: Peca | null) {
    if (this.selecionada && this.selecionada !== pc) this.tweens.add({ targets: this.selecionada.img, scale: this.selecionada.img.scale / 1.12, duration: 120 });
    this.selecionada = pc;
    if (pc) this.tweens.add({ targets: pc.img, scale: pc.img.scale * 1.12, duration: 120 });
  }

  private tocarPeca(pc: Peca) {
    if (pc.usada) return;
    this.agiu();
    audio.resposta('madeira', NOTA_FORMA[pc.forma], 0.5);
    this.olharTodos(pc.img.x, pc.img.y);
    // Ajuda alta: uma única cavidade compatível → um toque basta.
    const livres = this.vagasLivres();
    const auto = destinoAutomatico(pc.forma, livres.map((v) => v.forma), this.cfg.ponte.toqueUnico || this.ajuda.simplificado && livres.length === 1);
    if (auto !== null) { this.tentar(pc, livres[auto]); return; }
    if (this.selecionada === pc) { this.selecionar(null); return; }
    this.selecionar(pc);
    // Sugestão visual: a vaga compatível brilha (não resolve sozinha).
    const v = livres.find((x) => encaixa(pc.forma, x.forma) && (x.contorno || this.ajuda.simplificado));
    if (v) this.tweens.add({ targets: v.img, scale: v.img.scale * 1.08, duration: 200, yoyo: true, repeat: 1 });
  }

  private tocarVaga(v: Vaga) {
    this.agiu();
    if (v.cheia) return;
    if (this.selecionada) { this.tentar(this.selecionada, v); return; }
    // Sem peça na mão: o contorno pulsa e Joaquim olha para a peça certa.
    this.tweens.add({ targets: v.img, scale: v.img.scale * 1.08, duration: 150, yoyo: true });
    const pc = this.pecas.find((p) => !p.usada && p.forma === v.forma);
    if (pc) { this.turma[1]?.gesto('apontar', { x: pc.img.x, y: pc.img.y }); this.tweens.add({ targets: pc.img, y: pc.img.y - 30, duration: 200, yoyo: true }); }
  }

  private soltar(pc: Peca) {
    if (pc.usada) return;
    const tol = 160 * this.ajuda.tolerancia;
    const v = this.vagasLivres().map((x) => ({ x, d: Phaser.Math.Distance.Between(pc.img.x, pc.img.y, x.x, x.y) })).sort((a, b) => a.d - b.d)[0];
    if (v && v.d < tol) this.tentar(pc, v.x);
    else this.devolver(pc); // soltar fora devolve a peça
  }

  private devolver(pc: Peca, girar = false) {
    this.selecionar(null);
    this.tweens.add({ targets: pc.img, x: pc.casa.x, y: pc.casa.y, rotation: girar ? Math.PI * 2 : 0, duration: girar ? 900 : 500, ease: 'Sine.out', onComplete: () => { pc.img.rotation = 0; pc.boia?.resume(); } });
  }

  private tentar(pc: Peca, v: Vaga) {
    const certa = this.cfg.ponte.padrao ? v === this.proximaVaga() && encaixa(pc.forma, v.forma) : encaixa(pc.forma, v.forma);
    if (!certa) {
      // Peça incompatível boia de volta e gira para mostrar o contorno.
      audio.efeito('encaixe-errado');
      if (this.ajuda.falha(this.agora)) this.simplificar();
      this.devolver(pc, true);
      if (!this.ajuda.simplificado) void this.dizer('ponte-outra');
      return;
    }
    this.ajuda.acerto(this.agora);
    this.fixar(pc, v, true);
    this.ordem.push(pc.forma);
    this.objetivo('ponte', { ordem: this.ordem, cheias: this.vagas.map((x, i) => (x.cheia && !x.preenchida ? i : -1)).filter((i) => i >= 0) });
    if (!this.vagasLivres().length) void this.concluir();
  }

  /** Depois de duas tentativas: contornos aparecem e a tolerância aumenta. */
  private simplificar() {
    this.vagas.filter((v) => !v.contorno).forEach((v) => { v.contorno = true; v.img.setTexture(P.cavidade(this, v.forma)); });
  }

  private fixar(pc: Peca, v: Vaga, som: boolean) {
    pc.usada = true; v.cheia = true; pc.boia?.stop(); this.selecionar(null);
    this.alvos.ativar(pc.id, false);
    const vi = this.vagas.indexOf(v); this.alvos.ativar(`vaga-${vi}`, false);
    this.tweens.add({ targets: pc.img, x: v.x, y: v.y, rotation: 0, scale: v.img.scale, duration: som ? 380 : 0, ease: 'Back.out', onComplete: () => {
      pc.img.setDepth(1002);
      if (som) { audio.resposta('madeira', NOTA_FORMA[pc.forma], 0.9); this.turma[1]?.gesto('palmas'); this.tweens.add({ targets: v.tabua, y: v.y + 8, duration: 90, yoyo: true }); }
    } });
  }

  alvoCerto(): string | null {
    if (this.terminou || this.alvos.bloqueado) return null;
    const v = this.proximaVaga(); if (!v) return null;
    if (this.selecionada) return this.selecionada.forma === v.forma ? `vaga-${this.vagas.indexOf(v)}` : this.selecionada.id;
    return this.pecas.find((p) => !p.usada && p.forma === v.forma)?.id ?? null;
  }

  alvoAjuda(): PontoAjuda | null {
    const v = this.proximaVaga(); if (!v) return null;
    const pc = this.pecas.find((p) => !p.usada && p.forma === v.forma); if (!pc) return null;
    return { x: pc.img.x, y: pc.img.y, arrastarAte: this.cfg.ponte.toqueUnico ? undefined : { x: v.x, y: v.y } };
  }

  private async concluir() {
    if (this.terminou) return;
    this.terminou = true; this.alvos.bloqueado = true;
    await this.dizer('ponte-fim');
    // A turma atravessa tocando as tábuas na ordem dos encaixes.
    const tocadas = this.vagas.filter((v) => !v.preenchida);
    const seq = this.ordem.length ? this.ordem : tocadas.map((v) => v.forma);
    for (let i = 0; i < this.vagas.length; i++) {
      const v = this.vagas[i];
      this.turma.forEach((c, k) => c.andar(v.x - 40 + k * 30, v.y + 40 + k * 6, undefined, 900));
      const forma = seq[i % seq.length];
      audio.resposta('madeira', NOTA_FORMA[forma], 0.8);
      this.tweens.add({ targets: v.tabua, y: v.y + 10, duration: 100, yoyo: true });
      await this.esperar(420);
    }
    audio.efeito('quá');
    await this.dizer('ponte-qua');
    G.save.concluir('ponte', { encaixes: seq });
    G.save.dados.fase = 'mapa'; G.save.salvar();
    this.ir('Mapa');
  }
}
