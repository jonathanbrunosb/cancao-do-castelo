import Phaser from 'phaser';
import { audio } from '../../audio/motor';
import { narrador } from '../../audio/voz';
import { NOTA_FLOR } from '../../audio/composicao';
import type { Cor } from '../../content/dificuldade';
import { Bibi, Borboleta, Flor } from '../actors/atores';
import * as P from '../art/pintura';
import { G } from '../global';
import { CenaBase, type PontoAjuda } from './CenaBase';

interface EstadoJardim { abertas: Cor[]; notas: Cor[]; pedido: number; seq: number; fezPrimeira: boolean }

/** Fase 1 – Jardim das Flores (Gigi • cor e associação). Inclui a abertura. */
export class Jardim extends CenaBase {
  constructor() { super('Jardim'); }
  private flores: Flor[] = [];
  private borboleta!: Borboleta;
  private sino!: Phaser.GameObjects.Image;
  private janela!: Phaser.GameObjects.Image;
  private st!: EstadoJardim;
  private introRodando = false;
  private emSequencia = false;
  private sequencia: Cor[] = [];
  private terminou = false;

  create() {
    this.base();
    this.input.dragDistanceThreshold = 16; // um toque não vira arrasto
    this.flores = []; this.terminou = false; this.introRodando = false; this.emSequencia = false;
    const { W, H, retrato } = this;
    const gy = this.fundoJardim();
    // Janela da torre distante (acende no primeiro pouso)
    this.janela = this.add.image(retrato ? W * 0.62 : W * 0.6, H * (retrato ? 0.205 : 0.31), P.janelaTorre(this, false)).setScale(retrato ? 0.45 : 0.4);
    P.janelaTorre(this, true);
    // Sino no poste do jardim, com a borboleta dormindo
    const sx = retrato ? W * 0.5 : W * 0.43, sy = retrato ? H * 0.12 : H * 0.2;
    const poste = this.add.graphics();
    poste.fillStyle(0x6a4a2a).fillRoundedRect(sx - 150, sy - 70, 300, 18, 9).fillRoundedRect(sx + 132, sy - 70, 18, gy - sy + 90, 9);
    this.sino = this.add.image(sx, sy - 52, P.sinoTulipa(this)).setOrigin(0.5, 0).setScale(retrato ? 0.75 : 0.62);
    this.tweens.add({ targets: this.sino, rotation: { from: -0.18, to: 0.18 }, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.borboleta = new Borboleta(this, sx, sy - 40, retrato ? 0.9 : 0.75);
    this.borboleta.dormir();

    this.criarTurma();
    const cfgFlores = this.cfg.jardim.flores;
    const pos = (i: number, n: number) => retrato
      ? { x: W * (n === 2 ? 0.3 + i * 0.4 : 0.18 + i * 0.32), y: H * 0.93 }
      : { x: W * (n === 2 ? 0.58 + i * 0.22 : 0.52 + i * 0.18), y: H * 0.9 };
    cfgFlores.forEach((cor, i) => {
      const p = pos(i, cfgFlores.length);
      const f = new Flor(this, p.x, p.y, cor, retrato ? 0.95 : 0.9).setDepth(2000 + p.y);
      this.flores.push(f);
      this.alvos.add(`flor-${cor}`, f, () => this.tocarFlor(f), 150);
      this.alvos.centrarEm(`flor-${cor}`, 0, -320);
    });
    this.bibi = new Bibi(this, this.flores[0].x, this.flores[0].topo.y, retrato ? 0.85 : 0.7).setDepth(5000);
    this.input.setDraggable(this.bibi.setInteractive({ hitArea: new Phaser.Geom.Circle(0, 0, 130), hitAreaCallback: Phaser.Geom.Circle.Contains, draggable: true }));
    this.bibi.on('drag', (_p: unknown, x: number, y: number) => { if (!this.alvos.bloqueado) { this.bibi!.setPosition(x, y); this.agiu(); } });
    this.bibi.on('dragend', () => this.soltarBibi());
    this.bibi.on('pointerup', (p: Phaser.Input.Pointer) => { if (p.getDistance() < 12) this.tocarBibi(); });
    this.primeiroPlano();
    this.hud();

    const salvo = this.objetivo<EstadoJardim>('jardim');
    this.st = salvo && Array.isArray(salvo.abertas) ? salvo : { abertas: [], notas: [], pedido: 0, seq: 0, fezPrimeira: false };
    this.st.abertas.forEach((c) => this.flores.find((f) => f.cor === c)?.abrir());
    if (this.st.abertas.length) this.janela.setTexture('janela-acesa');

    if (!G.save.dados.introVista && !this.st.fezPrimeira) this.prepararAbertura();
    else { this.bibi.setAlpha(1).setPosition(this.flores[0].x, this.flores[0].topo.y - 300); this.mostrarFlores(true); this.anunciarPedido(); } // Bibi no alto: não cobre a flor
    this.time.addEvent({ delay: 60000 / 88, loop: true, callback: () => this.bibi?.piscar() });
  }

  private get pedidos(): Cor[] { return this.cfg.jardim.pedidos; }
  private get pedidoAtual(): Cor | null { return this.st.pedido < this.pedidos.length ? this.pedidos[this.st.pedido] : null; }

  private mostrarFlores(ja: boolean) {
    this.flores.forEach((f, i) => {
      f.setVisible(true);
      if (!ja) { f.setScale(0.5).setAlpha(0); this.tweens.add({ targets: f, alpha: 1, scale: this.retrato ? 0.95 : 0.9, duration: 600, delay: i * 150, ease: 'Back.out' }); }
    });
  }

  /** Abertura: gesto discreto de toque; o primeiro toque acorda a borboleta e libera o áudio. */
  private prepararAbertura() {
    this.bibi!.setAlpha(0);
    this.flores.forEach((f) => f.setVisible(false));
    this.alvos.lista.filter((a) => a.id.startsWith('flor')).forEach((a) => this.alvos.ativar(a.id, false));
    const dica = this.add.image(this.borboleta.x + 40, this.borboleta.y + 90, 'mao').setAlpha(0).setDepth(8000).setScale(this.retrato ? 1.2 : 0.9);
    this.tweens.add({ targets: dica, alpha: 0.85, scale: dica.scale * 0.88, duration: 700, yoyo: true, repeat: -1, delay: 600 });
    const acordar = () => {
      dica.destroy();
      audio.desbloquear(); audio.setVolume(G.save.dados.prefs.volume);
      void narrador.precarregar(['intro-1', 'intro-2', 'intro-3', 'intro-4', 'intro-5', 'jardim-tel-trim']);
      audio.efeito('acordar');
      this.borboleta.acordar();
      this.borboleta.voarPara(this.W * 0.85, this.H * 0.12, 2600, () => this.borboleta.setVisible(false));
      this.tweens.add({ targets: this.sino, scale: this.sino.scale * 1.06, duration: 120, yoyo: true });
      void this.abertura();
    };
    this.alvos.add('borboleta', this.borboleta, acordar, 140);
    // Qualquer toque na tela também acorda (resposta visual imediata).
    this.input.once('pointerdown', () => { if (this.alvos.lista.some((a) => a.id === 'borboleta')) { this.alvos.remover('borboleta'); acordar(); } });
  }

  private async abertura() {
    this.alvos.remover('borboleta');
    this.introRodando = true;
    const torre = { x: this.janela.x, y: this.janela.y };
    const ok = await narrador.roteiro(['intro-1', 'intro-2', 'intro-3', 'intro-4', 'intro-5'], (id) => {
      const f = id === 'intro-1' ? torre : id === 'intro-5' ? this.flores.find((x) => x.cor === 'amarela')!.topo : undefined;
      const quem = id === 'intro-1' || id === 'intro-5' ? 'gigi' : id === 'intro-2' ? 'joaquim' : id === 'intro-3' ? 'tel' : 'bibi';
      const gesto = { 'intro-1': 'olhar-torre', 'intro-2': 'palmas', 'intro-3': 'mao-orelha', 'intro-4': 'sair-flor', 'intro-5': 'apontar' }[id] as never;
      if (quem === 'bibi') this.sairBibi();
      else this.turma.find((c) => c.id === quem)?.gesto(gesto, f);
      if (id === 'intro-4' || id === 'intro-5') this.liberarFlores(id === 'intro-4');
    });
    this.introRodando = false;
    if (ok) this.anunciarPedido(false);
  }

  private sairBibi() {
    if (this.bibi!.alpha > 0) return;
    const fl = this.flores.find((f) => f.cor === 'amarela') ?? this.flores[0];
    this.bibi!.setPosition(fl.x, fl.topo.y).setAlpha(1).setScale(0.1 * Math.sign(this.bibi!.scaleX || 1));
    this.tweens.add({ targets: this.bibi, scale: this.retrato ? 0.85 : 0.7, duration: 500, ease: 'Back.out' });
    this.bibi!.voar(fl.x - 160, fl.topo.y - 260);
  }

  private liberarFlores(crescer: boolean) {
    if (this.flores[0].visible) return;
    this.sairBibi();
    this.mostrarFlores(!crescer);
    this.flores.forEach((f) => this.alvos.ativar(`flor-${f.cor}`, true));
    this.bibi!.carregar(`flor-${this.pedidoAtual ?? 'amarela'}-a`);
  }

  private anunciarPedido(falar = true) {
    if (this.terminou) return;
    if (this.emSequencia || (this.pedidoAtual === null && this.cfg.jardim.sequencia)) { void this.mostrarSequencia(); return; }
    const p = this.pedidoAtual;
    if (!p) { void this.concluir(); return; }
    this.bibi!.carregar(`flor-${p}-a`);
    this.flores.forEach((f) => f.destacar(f.cor === p));
    this.falaPista = p === 'amarela' ? 'intro-5' : `jardim-pede-${p}`;
    if (falar && this.st.fezPrimeira) void this.dizer(this.falaPista, this.flores.find((f) => f.cor === p)?.topo);
  }

  alvoAjuda(): PontoAjuda | null {
    if (this.introRodando && !this.flores[0]?.visible) return null;
    const c = this.emSequencia ? this.sequencia[this.st.seq] : this.pedidoAtual;
    const f = this.flores.find((x) => x.cor === c);
    if (!f) return null;
    return { x: f.topo.x, y: f.topo.y };
  }

  alvoCerto(): string | null {
    if (this.alvos.lista.some((a) => a.id === 'borboleta')) return 'borboleta';
    if (this.terminou || this.alvos.bloqueado) return null;
    const c = this.emSequencia ? this.sequencia[this.st.seq] : this.pedidoAtual;
    return c && this.flores[0]?.visible ? `flor-${c}` : null;
  }

  private tocarBibi() {
    if (this.emSequencia) void this.mostrarSequencia(true);
    else { this.bibi!.piscar(); audio.resposta('sino', 86, 0.5); }
  }

  private soltarBibi() {
    const b = this.bibi!;
    const tol = 220 * this.ajuda.tolerancia;
    const alvo = this.flores.filter((f) => f.visible).map((f) => ({ f, d: Phaser.Math.Distance.Between(b.x, b.y, f.topo.x, f.topo.y) })).sort((a, c) => a.d - c.d)[0];
    if (alvo && alvo.d < tol) this.tocarFlor(alvo.f);
    else b.voar(b.x, Math.min(b.y, this.H * 0.5)); // volta a voar sem penalidade
  }

  private registrarNota(c: Cor) {
    this.st.notas.push(c);
    if (this.st.notas.length > 8) this.st.notas.shift();
  }

  private tocarFlor(f: Flor) {
    if (this.terminou) return;
    // Se a criança antecipar a ação, interrompe a instrução e responde ao toque.
    if (narrador.atual) narrador.cancelar();
    if (!G.save.dados.introVista) { G.save.dados.introVista = true; this.liberarFlores(false); this.introRodando = false; }
    audio.desbloquear();
    this.agiu();
    f.dobrar();
    audio.resposta('sino', NOTA_FLOR[f.cor], 0.85);
    this.olharTodos(f.topo.x, f.topo.y);
    this.registrarNota(f.cor);

    if (this.emSequencia) { this.passoSequencia(f); return; }
    const pedido = this.pedidoAtual;
    if (!f.aberta) { f.abrir(); this.st.abertas.push(f.cor); }
    if (pedido && f.cor === pedido) {
      this.ajuda.acerto(this.agora);
      const primeira = !this.st.fezPrimeira;
      this.st.fezPrimeira = true;
      this.st.pedido++;
      this.objetivo('jardim', this.st);
      this.alvos.bloqueado = true;
      this.bibi!.pousar(f.topo.x + 20, f.topo.y - 150, async () => {
        audio.resposta('sino', NOTA_FLOR[f.cor] + 12, 0.7); // "trim"
        this.bibi!.piscar();
        if (primeira) { this.janela.setTexture('janela-acesa'); this.tweens.add({ targets: this.janela, scale: this.janela.scale * 1.3, duration: 200, yoyo: true }); }
        this.alvos.bloqueado = false;
        if (primeira) await this.dizer('jardim-tel-trim');
        this.anunciarPedido();
      });
    } else {
      // Outra flor: canta e Gigi a nomeia com carinho. Conquista mantida.
      if (this.ajuda.falha(this.agora)) this.simplificar();
      this.objetivo('jardim', this.st);
      void this.dizer(`jardim-nome-${f.cor}`, f.topo);
    }
  }

  /** Após duas tentativas frustradas: a flor pedida cresce e brilha mais. */
  private simplificar() {
    const c = this.emSequencia ? this.sequencia[this.st.seq] : this.pedidoAtual;
    const f = this.flores.find((x) => x.cor === c); if (!f) return;
    this.tweens.add({ targets: f, scale: f.scale * 1.15, duration: 400, ease: 'Back.out' });
    f.destacar(true);
  }

  // ---- nível inventor: repetir sequência de 3 cores ----
  private async mostrarSequencia(repetir = false) {
    this.sequencia = this.cfg.jardim.sequencia ?? [];
    this.emSequencia = true;
    this.falaPista = 'jardim-sequencia';
    this.alvos.bloqueado = true;
    if (!repetir) await this.dizer('jardim-sequencia');
    const inicio = repetir ? this.st.seq : 0;
    for (let i = inicio; i < this.sequencia.length; i++) {
      const f = this.flores.find((x) => x.cor === this.sequencia[i])!;
      await new Promise<void>((r) => this.bibi!.voar(f.topo.x, f.topo.y - 170, () => r(), 700));
      f.dobrar(); f.destacar(true); audio.resposta('sino', NOTA_FLOR[f.cor], 0.8);
      await this.esperar(repetir ? 700 : 450);
      f.destacar(false);
    }
    this.bibi!.voar(this.W * (this.retrato ? 0.5 : 0.7), this.H * (this.retrato ? 0.62 : 0.45));
    this.alvos.bloqueado = false;
    this.agiu();
  }

  private passoSequencia(f: Flor) {
    const esperado = this.sequencia[this.st.seq];
    if (f.cor === esperado) {
      if (!f.aberta) { f.abrir(); this.st.abertas.push(f.cor); }
      f.destacar(true); this.time.delayedCall(500, () => f.destacar(false));
      this.st.seq++;
      this.ajuda.acerto(this.agora);
      this.objetivo('jardim', this.st);
      if (this.st.seq >= this.sequencia.length) void this.concluir();
    } else {
      // Mantém o trecho acertado e mostra devagar só o próximo.
      if (this.ajuda.falha(this.agora)) this.simplificar();
      const certo = this.flores.find((x) => x.cor === esperado)!;
      this.bibi!.voar(certo.topo.x, certo.topo.y - 170, () => { certo.dobrar(); certo.destacar(true); audio.resposta('sino', NOTA_FLOR[certo.cor], 0.6); this.time.delayedCall(900, () => certo.destacar(false)); }, 1200);
    }
  }

  private async concluir() {
    if (this.terminou) return;
    this.terminou = true;
    this.alvos.bloqueado = true;
    const notas = this.st.notas.length ? this.st.notas : (this.pedidos as Cor[]);
    G.save.concluir('jardim', { flores: notas.slice(-4) });
    G.save.dados.introVista = true; G.save.dados.fase = 'mapa'; G.save.salvar();
    // O pólen desenha o caminho até a ponte.
    const ult = this.flores[this.flores.length - 1];
    const curva = new Phaser.Curves.CubicBezier(new Phaser.Math.Vector2(ult.topo.x, ult.topo.y), new Phaser.Math.Vector2(this.W * 0.9, this.H * 0.3), new Phaser.Math.Vector2(this.W * 0.95, this.H * 0.75), new Phaser.Math.Vector2(this.W + 80, this.H * 0.6));
    for (let i = 0; i < 40; i++) {
      const p = curva.getPoint(i / 39);
      const s = this.add.image(p.x, p.y, 'polen').setScale(0).setDepth(7500).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: s, scale: 1.6, duration: 300, delay: i * 40, yoyo: true, hold: 1500 });
    }
    audio.efeito('brilho');
    this.turma.forEach((c) => c.festejar());
    await this.dizer('jardim-fim');
    await this.esperar(400);
    this.ir('Mapa', { revelar: true });
  }
}
