import Phaser from 'phaser';
import { audio } from '../../audio/motor';
import { narrador } from '../../audio/voz';
import { fala } from '../../content/pt-BR/falas';
import { DIFICULDADE, type ConfigFases } from '../../content/dificuldade';
import { Ajuda } from '../../state/ajuda';
import type { FaseId } from '../../state/save';
import { Bibi, Crianca } from '../actors/atores';
import * as P from '../art/pintura';
import { Alvos } from '../input/alvos';
import { G, fator } from '../global';

export interface PontoAjuda { x: number; y: number; arrastarAte?: { x: number; y: number } }

/** Base comum das cenas: interface (casa e alto-falante), ajuda progressiva, falas e transições. */
export abstract class CenaBase extends Phaser.Scene {
  alvos!: Alvos;
  ajuda!: Ajuda;
  bibi?: Bibi;
  turma: Crianca[] = [];
  W = 1920; H = 1080; retrato = false;
  protected mao!: Phaser.GameObjects.Image;
  protected falaPista = 'pista-toque';
  private saindo = false;

  get cfg(): ConfigFases { return DIFICULDADE[G.save.dados.ajuda]; }
  get agora(): number { return this.time.now; }

  /** Configuração comum; chamar no início de create(). */
  base() {
    this.W = this.scale.width; this.H = this.scale.height; this.retrato = this.H > this.W;
    G.retrato = this.retrato; G.W = this.W; G.H = this.H;
    this.saindo = false; this.turma = []; this.bibi = undefined;
    P.iconesInterface(this);
    this.alvos = new Alvos(this);
    this.ajuda = new Ajuda(this.time.now);
    this.tweens.timeScale = fator(); this.time.timeScale = fator();
    narrador.velocidade = G.rapido ? 4 : 1;
    this.mao = this.add.image(0, 0, 'mao').setDepth(8000).setVisible(false).setOrigin(0.4, 0.05);
    this.cameras.main.fadeIn(G.movimentoReduzido ? 0 : 350, 255, 236, 200);
    this.events.once('shutdown', () => { narrador.cancelar(); audio.pararLoop(); this.tweens.killAll(); });
    this.expor();
  }

  /** Ganchos de teste (window.__cc): cena atual, alvos em px CSS e próximo alvo esperado. */
  expor() {
    (window as unknown as { __cc: unknown }).__cc = { cena: this.scene.key, alvos: () => this.alvos.emCss(), save: G.save.dados, ocupado: () => this.alvos.bloqueado, proximo: () => this.alvoCerto(), livre: () => this.modoLivre() };
  }

  /** Momento de escolha livre da criança (improviso), usado pelos testes para variar a partida. */
  modoLivre(): boolean { return false; }

  /** Botões fixos: casinha (pausa) e alto-falante (repete a pista). */
  hud() {
    const m = Math.max(80, this.retrato ? 100 : 80);
    const casa = this.add.image(m, m, 'ui-casa').setDepth(7000).setScrollFactor(0);
    const som = this.add.image(this.W - m, m, 'ui-som').setDepth(7000).setScrollFactor(0);
    this.alvos.add('casa', casa, () => this.pausar(), 70);
    this.alvos.add('som', som, () => { this.pulsar(som); this.pista(); }, 70);
  }

  pulsar(o: Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject, s = 1.12) {
    const t = o as unknown as { scaleX: number; scaleY: number };
    this.tweens.add({ targets: o, scaleX: t.scaleX * s, scaleY: t.scaleY * s, duration: 90, yoyo: true });
  }

  pausar() {
    if (this.saindo) return;
    narrador.cancelar();
    audio.suspender();
    this.scene.launch('Pausa', { de: this.scene.key });
    this.scene.pause();
  }

  /** Alto-falante: repete a pista falada e Bibi demonstra. */
  pista() {
    this.ajuda.acaoRelevante(this.agora);
    void this.dizer(this.falaPista);
    this.demonstrar();
  }

  /** Para os testes de navegador: o alvo que faz a história avançar agora. */
  alvoCerto(): string | null { return null; }

  /** Onde a ajuda deve apontar agora (null = nada a fazer). */
  alvoAjuda(): PontoAjuda | null { return null; }

  /** Fala com gesto do personagem correspondente. */
  async dizer(id: string, alvo?: { x: number; y: number }): Promise<boolean> {
    const f = fala(id);
    const ator = this.turma.find((c) => c.id === f.quem);
    if (ator && f.gesto !== 'nenhum') ator.gesto(f.gesto, alvo);
    if (f.quem === 'bibi' && this.bibi) this.bibi.piscar();
    return narrador.dizer(id);
  }

  protected olharTodos(x: number, y: number) { this.turma.forEach((c) => c.olhar(x, y)); }

  /** Mão fantasma mostra o gesto sem resolver. */
  demonstrar() {
    const a = this.alvoAjuda(); if (!a) return;
    this.tweens.killTweensOf(this.mao);
    this.mao.setPosition(a.x + 30, a.y + 60).setAlpha(0).setVisible(true).setScale(this.retrato ? 1.3 : 1);
    if (a.arrastarAte) {
      this.tweens.chain({ targets: this.mao, tweens: [
        { alpha: 0.9, duration: 250 },
        { x: a.arrastarAte.x + 30, y: a.arrastarAte.y + 60, duration: 1100, ease: 'Sine.inOut' },
        { alpha: 0, duration: 300 }
      ], onComplete: () => this.mao.setVisible(false) });
    } else {
      this.tweens.chain({ targets: this.mao, tweens: [
        { alpha: 0.9, duration: 250 },
        { scale: this.mao.scale * 0.85, duration: 180, yoyo: true, repeat: 2 },
        { alpha: 0, duration: 300 }
      ], onComplete: () => this.mao.setVisible(false) });
    }
    if (this.bibi) this.bibi.olharPara(a.x);
  }

  /** Bibi olha para o alvo (6 s) ou demonstra (12 s). */
  update() {
    if (this.alvos?.bloqueado || narrador.atual) { this.ajuda?.acaoRelevante(this.agora); return; }
    const m = this.ajuda?.tick(this.agora / fator());
    if (!m) return;
    const a = this.alvoAjuda(); if (!a) return;
    if (m === 'olhar') { this.bibi?.voar(a.x + (this.retrato ? 0 : 120), a.y - 160); this.olharTodos(a.x, a.y); }
    if (m === 'demonstrar') this.demonstrar();
  }

  /** Marca ação relevante (zera os tempos da ajuda). */
  agiu() { this.ajuda.acaoRelevante(this.agora / fator()); this.mao.setVisible(false); }

  /** Transição segura: bloqueia toques, cancela falas e música. */
  ir(cena: string, dados?: object) {
    if (this.saindo) return;
    this.saindo = true; this.alvos.bloqueado = true;
    narrador.cancelar(); audio.pararLoop();
    this.cameras.main.fadeOut(G.movimentoReduzido ? 0 : 400, 255, 236, 200);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(cena, dados));
    if (G.movimentoReduzido) this.scene.start(cena, dados);
  }

  /** Salva o progresso parcial da fase (retomada no meio). */
  objetivo<T>(fase: FaseId, valor?: T): T | undefined {
    if (valor !== undefined) { G.save.dados.objetivos[fase] = valor; G.save.dados.fase = fase; G.save.salvar(); return valor; }
    return G.save.dados.objetivos[fase] as T | undefined;
  }

  esperar(ms: number) { return new Promise<void>((r) => this.time.delayedCall(ms, r)); }

  // ---------- cenário compartilhado ----------
  fundoJardim(castelo = true) {
    const { W, H } = this;
    this.add.image(0, 0, P.ceu(this, W, H)).setOrigin(0);
    if (castelo) {
      const c = this.add.image(this.retrato ? W * 0.62 : W * 0.6, H * (this.retrato ? 0.34 : 0.5), P.castelo(this)).setOrigin(0.5, 1).setScale(this.retrato ? 0.62 : 0.55).setAlpha(0.95);
      c.setTint(0xfff0f4);
    }
    this.add.image(0, 0, P.colinas(this, W, H)).setOrigin(0);
    const gy = H * (this.retrato ? 0.42 : 0.58);
    this.add.image(0, gy, P.gramado(this, W, H - gy)).setOrigin(0);
    this.add.image(this.retrato ? -60 : -40, gy + 30, P.arvore(this)).setOrigin(0.2, 1).setScale(this.retrato ? 1.2 : 1.15);
    for (let i = 0; i < 4; i++) this.add.image(W * (0.2 + i * 0.24), gy + 20, P.arbusto(this, `arb-${i}`, i % 2 === 0)).setOrigin(0.5, 1).setScale(0.8);
    return gy;
  }
  primeiroPlano() {
    const { W, H } = this;
    this.add.image(-40, H + 30, P.arbusto(this, 'arb-fp1', true, 420, 260)).setOrigin(0, 1).setDepth(6000);
    this.add.image(W + 40, H + 30, P.arbusto(this, 'arb-fp2', true, 420, 260)).setOrigin(1, 1).setDepth(6000);
  }

  /** Posiciona a turma: à esquerda em paisagem; acima dos objetos em retrato. */
  criarTurma(escala?: number, posicoes?: { x: number; y: number }[]) {
    const { W, H } = this;
    const e = escala ?? (this.retrato ? 0.92 : 0.95);
    const pos = posicoes ?? (this.retrato
      ? [{ x: W * 0.2, y: H * 0.47 }, { x: W * 0.5, y: H * 0.48 }, { x: W * 0.78, y: H * 0.49 }]
      : [{ x: W * 0.1, y: H * 0.9 }, { x: W * 0.22, y: H * 0.93 }, { x: W * 0.33, y: H * 0.94 }]);
    const ids = ['gigi', 'joaquim', 'tel'] as const;
    this.turma = ids.map((id, i) => new Crianca(this, pos[i].x, pos[i].y, id, e).setDepth(3000 + pos[i].y));
    return this.turma;
  }
}
