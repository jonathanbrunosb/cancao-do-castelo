import Phaser from 'phaser';
import { audio } from '../../audio/motor';
import { BPM, BPM_TARTARUGA, CAMADAS, NOTA_COGUMELO, NOTA_FLOR, NOTA_FORMA, NOTA_AGUA, type Instrumento } from '../../audio/composicao';
import { Bibi, Borboleta } from '../actors/atores';
import * as P from '../art/pintura';
import { G } from '../global';
import { CenaBase, type PontoAjuda } from './CenaBase';

type Camada = typeof CAMADAS[number];

/** Fase 5 – Festa no Castelo (todos • criação e escuta). */
export class Festa extends CenaBase {
  constructor() { super('Festa'); }
  private objetos = new Map<Camada, Phaser.GameObjects.Container>();
  private janelas = new Map<Camada, Phaser.GameObjects.Image>();
  private ouvidos = new Set<Camada>();
  private ligadas = new Set<Camada>();
  private sinoGrande!: Phaser.GameObjects.Image;
  private sinoDesceu = false;
  private loopIniciado = false;
  private bpm = BPM;
  private tocandoFinal = false;
  private livre = false;

  create(dados: { livre?: boolean }) {
    this.base();
    this.objetos.clear(); this.janelas.clear(); this.ouvidos.clear(); this.ligadas.clear();
    this.sinoDesceu = false; this.loopIniciado = false; this.bpm = BPM; this.tocandoFinal = false;
    this.livre = !!dados?.livre || G.save.dados.concluidas.includes('festa');
    const { W, H, retrato } = this;
    const fundo = this.add.graphics();
    fundo.fillGradientStyle(0xf6c9d8, 0xf6c9d8, 0xe08aa6, 0xe08aa6, 1).fillRect(0, 0, W, H);
    fundo.fillStyle(0xffffff, 0.08); for (let i = 0; i < 10; i++) fundo.fillRect(i * W / 10, 0, W / 20, H);
    // quatro janelas acompanham as camadas
    P.janelaTorre(this, true); P.janelaTorre(this, false);
    CAMADAS.forEach((c, i) => {
      const x = W * (0.2 + i * 0.2), y = H * (retrato ? 0.1 : 0.16);
      this.janelas.set(c, this.add.image(x, y, 'janela-apagada').setScale(retrato ? 1.6 : 1.5));
    });
    this.add.image(W / 2, H * (retrato ? 0.72 : 0.78), 'palco').setDisplaySize(W * (retrato ? 1.1 : 0.9), H * (retrato ? 0.2 : 0.32));
    // sino central, alto (desce quando todos os instrumentos foram ouvidos)
    this.sinoGrande = this.add.image(W / 2, -260, P.sinoTulipa(this, 'sino-rosto', '#ffcf4a', true)).setScale(retrato ? 1.25 : 1.1).setDepth(500);
    const corda = this.add.rectangle(W / 2, 0, 8, 10, 0x8a5a1a).setOrigin(0.5, 0).setDepth(499);
    const corda1 = () => corda.setSize(8, Math.max(0, this.sinoGrande.y + 10));
    this.events.on('update', corda1);
    this.events.once('shutdown', () => this.events.off('update', corda1));
    // objetos conhecidos em tamanho grande
    const esp = retrato ? [[0.27, 0.62], [0.73, 0.62], [0.27, 0.82], [0.73, 0.82]] : [[0.2, 0.74], [0.4, 0.8], [0.6, 0.8], [0.8, 0.74]];
    CAMADAS.forEach((c, i) => {
      const cont = this.add.container(W * esp[i][0], H * esp[i][1]).setDepth(1000 + i);
      this.desenharObjeto(cont, c);
      cont.setVisible(this.livre).setScale(retrato ? 1.05 : 1);
      this.objetos.set(c, cont);
      this.alvos.add(`obj-${c}`, cont, () => this.tocarObjeto(c), 130);
      this.alvos.ativar(`obj-${c}`, this.livre);
    });
    this.alvos.add('sino', this.sinoGrande, () => void this.final(), 150);
    this.alvos.ativar('sino', false);
    this.criarTurma(retrato ? 0.75 : 0.85, retrato ? [{ x: W * 0.15, y: H * 0.5 }, { x: W * 0.5, y: H * 0.47 }, { x: W * 0.85, y: H * 0.5 }] : [{ x: W * 0.06, y: H * 0.92 }, { x: W * 0.94, y: H * 0.93 }, { x: W * 0.12, y: H * 0.96 }]);
    this.bibi = new Bibi(this, W * 0.5, H * (retrato ? 0.36 : 0.42), retrato ? 0.75 : 0.6).setDepth(5000);
    if (this.cfg.festa.velocidades) {
      const tart = this.add.image(W * (retrato ? 0.38 : 0.44), H * (retrato ? 0.95 : 0.95), 'ui-tartaruga').setDepth(6500);
      const lebre = this.add.image(W * (retrato ? 0.62 : 0.56), H * (retrato ? 0.95 : 0.95), 'ui-lebre').setDepth(6500);
      this.alvos.add('tartaruga', tart, () => this.velocidade(BPM_TARTARUGA, tart), 65);
      this.alvos.add('lebre', lebre, () => this.velocidade(BPM, lebre), 65);
    }
    this.hud();
    audio.desbloquear();
    const salvo = this.objetivo<{ ouvidos: Camada[] }>('festa');
    salvo?.ouvidos?.forEach((c) => this.ouvidos.add(c));
    this.falaPista = 'festa-2';
    if (this.livre || this.ouvidos.size) { this.mostrarObjetos(false); if (this.ouvidos.size >= 4 || this.livre) this.descerSino(false); }
    else void this.abertura();
  }

  private desenharObjeto(c: Phaser.GameObjects.Container, cam: Camada) {
    const glow = this.add.image(0, -20, 'brilho').setScale(2.8).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
    c.add(glow); c.setData('glow', glow);
    if (cam === 'sino') {
      const m = G.save.dados.motivos.flores.length ? G.save.dados.motivos.flores : ['amarela'];
      c.add(this.add.image(0, -20, 'sino-laco').setScale(0.6));
      m.slice(0, 3).forEach((cor, i) => c.add(this.add.image(-60 + i * 60, 90, P.flor(this, cor as P.CorFlor, true)).setScale(0.25)));
    } else if (cam === 'madeira') {
      c.add(this.add.image(0, 0, 'xilofone').setScale(0.65));
      (['circulo', 'triangulo', 'quadrado'] as const).forEach((f, i) => c.add(this.add.image(-70 + i * 70, 95, P.peca(this, f)).setScale(0.22)));
    } else if (cam === 'agua') {
      c.add(this.add.image(0, 10, P.agua(this, 300, 170)));
      c.add(this.add.image(0, -20, 'patinho').setScale(0.4));
    } else {
      ['cogumelo-roxo', 'cogumelo-vermelho', 'cogumelo-azul'].forEach((k, i) => c.add(this.add.image(-100 + i * 100, 80, k).setOrigin(0.5, 1).setScale(0.42 - i * 0.07)));
    }
  }

  private mostrarObjetos(animar: boolean) {
    [...this.objetos.entries()].forEach(([c, o], i) => {
      o.setVisible(true); this.alvos.ativar(`obj-${c}`, true);
      if (animar) { const s = o.scale; o.setScale(0.01); this.tweens.add({ targets: o, scale: s, duration: 500, delay: i * 200, ease: 'Back.out' }); }
    });
  }

  private async abertura() {
    this.alvos.bloqueado = true;
    // Salão quieto. Bibi tenta tocar o sininho sozinha.
    this.bibi?.piscar(); audio.resposta('sino', 86, 0.35);
    await this.dizer('festa-1');
    await this.dizer('festa-2');
    this.alvos.bloqueado = false;
    this.mostrarObjetos(true);
  }

  private notaImediata(c: Camada) {
    const m = G.save.dados.motivos;
    if (c === 'sino') audio.resposta('sino', NOTA_FLOR[m.flores[0] ?? 'amarela'], 0.8);
    if (c === 'madeira') audio.resposta('madeira', NOTA_FORMA[m.encaixes[0] ?? 'circulo'], 0.8);
    if (c === 'agua') audio.resposta('agua', NOTA_AGUA[0], 0.8);
    if (c === 'cogumelo') audio.resposta('cogumelo', NOTA_COGUMELO[m.eco[0] ?? 1] + 12, 0.8);
  }

  private tocarObjeto(c: Camada) {
    if (this.tocandoFinal) return;
    this.agiu();
    const o = this.objetos.get(c)!;
    this.pulsar(o, 1.1);
    this.notaImediata(c); // resposta sonora imediata
    if (!this.loopIniciado) { audio.iniciarLoop(G.save.dados.motivos, ['base'], this.bpm, (p, n) => this.aoPasso(p, n)); this.loopIniciado = true; }
    const podeDesligar = this.cfg.festa.podeDesligar;
    if (this.ligadas.has(c)) {
      if (podeDesligar) { this.ligadas.delete(c); audio.desligarCamada(c); }
    } else { this.ligadas.add(c); audio.ligarCamada(c); } // entra sincronizada no próximo pulso
    this.atualizarJanelas();
    this.ouvidos.add(c);
    this.objetivo('festa', { ouvidos: [...this.ouvidos] });
    this.turma.forEach((k) => k.olhar(o.x, o.y));
    if (this.ouvidos.size >= 4 && !this.sinoDesceu) this.descerSino(true);
  }

  private atualizarJanelas() {
    CAMADAS.forEach((c) => { this.janelas.get(c)!.setTexture(this.ligadas.has(c) || this.tocandoFinal ? 'janela-acesa' : 'janela-apagada'); (this.objetos.get(c)!.getData('glow') as Phaser.GameObjects.Image).setAlpha(this.ligadas.has(c) ? 0.6 : 0); });
  }

  private aoPasso(passo: number, notas: { inst: Instrumento }[]) {
    if (passo % 2 === 0) this.bibi?.piscar();
    notas.forEach((n) => {
      const j = this.janelas.get(n.inst as Camada);
      if (j) this.tweens.add({ targets: j, scale: j.scale * 1.08, duration: 90, yoyo: true });
    });
  }

  private velocidade(bpm: number, botao: Phaser.GameObjects.Image) {
    this.agiu(); this.pulsar(botao);
    this.bpm = bpm; audio.setBpm(bpm);
    if (this.tocandoFinal) this.turma.forEach((k) => k.dancar(bpm));
  }

  private descerSino(falar: boolean) {
    this.sinoDesceu = true;
    this.tweens.add({ targets: this.sinoGrande, y: this.H * (this.retrato ? 0.3 : 0.34), duration: falar ? 1800 : 0, ease: 'Bounce.out', onComplete: () => this.alvos.ativar('sino', true) });
    this.falaPista = 'festa-sino';
    if (falar) this.time.delayedCall(1900, () => void this.dizer('festa-sino', this.sinoGrande));
  }

  alvoCerto(): string | null {
    if (this.tocandoFinal || this.alvos.bloqueado) return null;
    if (this.sinoDesceu) return this.alvos.lista.find((a) => a.id === 'sino')?.ativo ? 'sino' : null;
    const c = CAMADAS.find((x) => !this.ouvidos.has(x));
    return c && this.objetos.get(c)?.visible ? `obj-${c}` : null;
  }

  alvoAjuda(): PontoAjuda | null {
    if (this.tocandoFinal) return null;
    if (this.sinoDesceu) return { x: this.sinoGrande.x, y: this.sinoGrande.y };
    const c = CAMADAS.find((x) => !this.ouvidos.has(x));
    const o = c ? this.objetos.get(c) : null;
    return o && o.visible ? { x: o.x, y: o.y } : null;
  }

  /** Oito compassos com os quatro instrumentos, refrão em duas frases e acorde final. */
  private async final() {
    if (this.tocandoFinal) return;
    this.tocandoFinal = true; this.agiu();
    this.alvos.lista.filter((a) => a.id.startsWith('obj-') || a.id === 'sino').forEach((a) => this.alvos.ativar(a.id, false));
    audio.resposta('sino', 74, 1);
    audio.iniciarLoop(G.save.dados.motivos, ['base', ...CAMADAS], this.bpm, (p, n) => this.aoPasso(p, n));
    CAMADAS.forEach((c) => this.ligadas.add(c));
    this.atualizarJanelas();
    this.turma.forEach((k) => k.dancar(this.bpm));
    this.tweens.add({ targets: this.sinoGrande, rotation: { from: -0.12, to: 0.12 }, duration: 60000 / this.bpm, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const compasso = () => (4 * 60000) / this.bpm;
    await this.esperar(8 * compasso());
    await this.dizer('refrao-1');
    await this.esperar(2 * compasso()); // resposta instrumental
    await this.dizer('refrao-2');
    audio.pararLoop();
    audio.acordeFinal();
    this.turma.forEach((k) => { k.parar(); k.festejar(); });
    // A borboleta da abertura pousa no sino e canta um "trim" minúsculo.
    const b = new Borboleta(this, -80, this.H * 0.2, this.retrato ? 0.9 : 0.75).setDepth(5200);
    b.acordar();
    await new Promise<void>((r) => b.voarPara(this.sinoGrande.x, this.sinoGrande.y - this.sinoGrande.displayHeight * 0.45, 2200, () => r()));
    b.dormir();
    audio.resposta('sino', 98, 0.25);
    await this.dizer('festa-fim');
    G.save.concluir('festa', {});
    G.save.dados.musicaSalva = true; G.save.dados.fase = 'final'; G.save.salvar();
    await this.esperar(800);
    this.ir('Final');
  }
}
