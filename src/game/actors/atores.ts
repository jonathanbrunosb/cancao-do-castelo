import Phaser from 'phaser';
import { ELENCO, type PersonagemId } from '../../content/elenco';
import type { Gesto } from '../../content/pt-BR/falas';
import * as P from '../art/pintura';
import { G } from '../global';

const amp = (v: number) => (G.movimentoReduzido ? v * 0.25 : v);

/** Poses ilustradas de cada criança (public/assets/arte, recortadas de turma.png). */
export const POSES = ['frente', 'lado', 'andar-1', 'andar-2'] as const;
export function carregarArte(cena: Phaser.Scene) {
  for (const k of ['gigi', 'joaquim', 'tel']) for (const p of POSES) cena.load.image(`${k}-${p}`, `assets/arte/${k}-${p}.png`);
  for (const k of ['patinho', 'vitoria-regia', 'bibi', 'cogumelo-roxo', 'cogumelo-vermelho', 'cogumelo-azul', 'sino-laco', 'xilofone']) cena.load.image(k, `assets/arte/${k}.png`);
  cena.load.image('vale', 'assets/arte/vale.jpg');
}

/**
 * Criança ilustrada em camadas: sombra de contato + pose.
 * Respira, olha para o alvo (vira de lado), anda trocando quadros com os pés no chão
 * e festeja com gesto próprio de cada uma.
 */
export class Crianca extends Phaser.GameObjects.Container {
  id: PersonagemId;
  private corpo: Phaser.GameObjects.Image;
  private sombra: Phaser.GameObjects.Image;
  andando = false;
  private gestoTween: Phaser.Tweens.Tween[] = [];
  private timers: Phaser.Time.TimerEvent[] = [];
  private respira: Phaser.Tweens.Tween;
  escalaBase: number;

  constructor(cena: Phaser.Scene, x: number, y: number, id: 'gigi' | 'joaquim' | 'tel', escala = 1) {
    super(cena, x, y);
    this.id = id;
    void ELENCO[id];
    const alt = id === 'gigi' ? 1.18 : id === 'joaquim' ? 1.0 : 0.9;
    this.escalaBase = escala * alt;
    this.sombra = cena.add.image(0, 0, P.sombraContato(cena)).setScale(0.55, 0.9);
    this.corpo = cena.add.image(0, 6, `${id}-frente`).setOrigin(0.5, 1);
    this.add([this.sombra, this.corpo]);
    this.setScale(this.escalaBase);
    cena.add.existing(this);
    this.respira = cena.tweens.add({ targets: this.corpo, scaleY: 1 + amp(0.022), scaleX: 1 - amp(0.008), duration: 1600 + Math.random() * 400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  private pose(p: typeof POSES[number], dir = 1) { this.corpo.setTexture(`${this.id}-${p}`); this.corpo.flipX = dir < 0; }

  /** Olha para um ponto: vira de lado na direção do alvo e depois volta de frente. */
  olhar(x: number, _y?: number) {
    if (this.andando) return;
    if (Math.abs(x - this.x) < 60) { this.pose('frente'); return; }
    this.pose('lado', x < this.x ? -1 : 1);
    this.depois(1400, () => { if (!this.andando) this.pose('frente'); });
  }

  private depois(ms: number, f: () => void) { this.timers.push(this.scene.time.delayedCall(ms, f)); }
  private limparGesto() {
    this.gestoTween.forEach((t) => t.stop()); this.gestoTween = [];
    this.timers.forEach((t) => t.remove()); this.timers = [];
    this.corpo.setPosition(0, 6).setRotation(0); this.corpo.scaleX = 1;
  }
  private tw(cfg: Phaser.Types.Tweens.TweenBuilderConfig) { const t = this.scene.tweens.add(cfg); this.gestoTween.push(t); return t; }

  gesto(g: Gesto, alvo?: { x: number; y: number }) {
    this.limparGesto();
    const dir = alvo ? (alvo.x < this.x ? -1 : 1) : 1;
    switch (g) {
      case 'apontar': this.pose('lado', dir); this.tw({ targets: this.corpo, rotation: dir * amp(0.1), duration: 220, yoyo: true, hold: 1100 }); this.depois(1600, () => this.pose('frente')); break;
      case 'olhar-torre': this.pose('lado', 1); this.tw({ targets: this.corpo, rotation: -amp(0.06), duration: 300, yoyo: true, hold: 1200 }); this.depois(1800, () => this.pose('frente')); break;
      case 'palmas': this.pose('frente'); this.tw({ targets: this.corpo, scaleX: 0.94, duration: 120, yoyo: true, repeat: 3 }); break;
      case 'mao-orelha': this.pose('lado', -dir); this.tw({ targets: this.corpo, rotation: -dir * amp(0.14), duration: 300, yoyo: true, hold: 1100 }); this.depois(1700, () => this.pose('frente')); break;
      case 'imitar-sino': case 'imitar-pato': this.pose('frente'); this.tw({ targets: this.corpo, rotation: { from: -amp(0.1), to: amp(0.1) }, duration: 160, yoyo: true, repeat: 3 }); break;
      case 'sussurrar': this.pose('lado', dir); this.tw({ targets: this.corpo, scaleY: 0.95, duration: 300, yoyo: true, hold: 900 }); this.depois(1500, () => this.pose('frente')); break;
      case 'olhar-jogador': case 'acenar': this.pose('frente'); this.tw({ targets: this.corpo, rotation: amp(0.05), duration: 220, yoyo: true, repeat: 3 }); break;
      case 'festejar': this.festejar(); break;
      default: this.olhar(alvo?.x ?? this.x); break;
    }
  }

  /** Cada criança festeja do seu jeito: Gigi gira, Joaquim quica, Theo dá pulinhos. */
  festejar() {
    this.limparGesto(); this.pose('frente');
    if (this.id === 'gigi') this.tw({ targets: this.corpo, scaleX: -1, duration: 260, yoyo: true, repeat: 1, ease: 'Sine.inOut' });
    else if (this.id === 'joaquim') this.tw({ targets: this.corpo, scaleY: 0.86, y: 6, duration: 140, yoyo: true, repeat: 3, ease: 'Quad.out' });
    else this.tw({ targets: this.corpo, y: -amp(70), duration: 220, yoyo: true, repeat: 2, ease: 'Quad.out' });
  }

  dancar(bpm: number) {
    this.limparGesto();
    const ms = 60000 / bpm;
    let f = 0;
    this.timers.push(this.scene.time.addEvent({ delay: ms, loop: true, callback: () => this.pose((f++ % 2 ? 'andar-1' : 'andar-2'), f % 4 < 2 ? 1 : -1) }));
    this.tw({ targets: this.corpo, rotation: { from: -amp(0.08), to: amp(0.08) }, duration: ms, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tw({ targets: this.corpo, y: -amp(18), duration: ms / 2, yoyo: true, repeat: -1, ease: 'Quad.out' });
  }
  parar() { this.limparGesto(); this.pose('frente'); }

  /** Anda até x,y trocando quadros de caminhada; os pés seguem apoiados no chão. */
  andar(x: number, y: number, aoChegar?: () => void, velocidade = 420) {
    this.limparGesto();
    const dist = Phaser.Math.Distance.Between(this.x, this.y, x, y);
    if (dist < 4) { aoChegar?.(); return; }
    this.andando = true;
    const dir = x < this.x ? -1 : 1;
    const ciclo = ['andar-1', 'lado', 'andar-2', 'lado'] as const;
    let i = 0;
    this.pose('andar-1', dir);
    this.timers.push(this.scene.time.addEvent({ delay: 130, loop: true, callback: () => this.pose(ciclo[++i % 4], dir) }));
    this.respira.pause();
    this.scene.tweens.add({ targets: this, x, y, duration: (dist / velocidade) * 1000, ease: 'Linear', onComplete: () => {
      this.andando = false; this.limparGesto(); this.respira.resume(); this.pose('frente'); aoChegar?.();
    } });
  }
}

/** Bibi: voa em curvas, pousa, o sino pisca no ritmo. */
export class Bibi extends Phaser.GameObjects.Container {
  private asas: Phaser.GameObjects.Image[];
  sino: Phaser.GameObjects.Image;
  private brilhoSino: Phaser.GameObjects.Image;
  simbolo: Phaser.GameObjects.Image | null = null;
  private voo: Phaser.Tweens.Tween | null = null;
  private flutua: Phaser.Tweens.Tween;
  pousada = false;

  constructor(cena: Phaser.Scene, x: number, y: number, escala = 1) {
    super(cena, x, y);
    P.bibi(cena);
    const corpo = cena.add.image(0, 0, 'bibi').setScale(0.5);
    const asa = cena.add.image(30, -55, 'bibi-asa').setOrigin(0.2, 0.9).setRotation(-0.2).setAlpha(0.55);
    this.asas = [asa];
    this.sino = cena.add.image(-30, 95, 'bibi-sino').setScale(0.26);
    this.brilhoSino = cena.add.image(-30, 105, P.brilho(cena)).setScale(0.6).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
    this.add([corpo, asa, this.brilhoSino, this.sino]);
    this.setScale(escala);
    cena.add.existing(this);
    cena.tweens.add({ targets: this.asas, scaleY: 0.3, duration: 70, yoyo: true, repeat: -1 });
    cena.tweens.add({ targets: corpo, rotation: { from: -0.04, to: 0.04 }, duration: 260, yoyo: true, repeat: -1 });
    this.flutua = cena.tweens.add({ targets: this, y: y - amp(14), duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }
  /** Pisca o sino (chamado no pulso da música). */
  piscar() { this.scene.tweens.add({ targets: this.brilhoSino, alpha: { from: 0.95, to: 0 }, duration: 280 }); this.scene.tweens.add({ targets: this.sino, rotation: { from: 0.3, to: 0 }, duration: 280 }); }
  carregar(textura: string | null) {
    this.simbolo?.destroy(); this.simbolo = null;
    if (textura) { this.simbolo = this.scene.add.image(60, 70, textura).setScale(0.32); this.add(this.simbolo); }
  }
  /** Voo em curva (bezier) até x,y. */
  voar(x: number, y: number, aoChegar?: () => void, dur = 1100) {
    this.voo?.stop(); this.flutua.pause(); this.pousada = false;
    const x0 = this.x, y0 = this.y;
    const cx = (x0 + x) / 2 + (y0 - y) * 0.3, cy = Math.min(y0, y) - Math.abs(x - x0) * 0.25 - 80;
    const curva = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(x0, y0), new Phaser.Math.Vector2(cx, cy), new Phaser.Math.Vector2(x, y));
    const o = { t: 0 };
    this.scaleX = Math.abs(this.scaleX) * (x < x0 ? 1 : -1);
    this.voo = this.scene.tweens.add({ targets: o, t: 1, duration: G.movimentoReduzido ? dur * 0.6 : dur, ease: 'Sine.inOut',
      onUpdate: () => { const p = curva.getPoint(o.t); this.setPosition(p.x, p.y); this.rotation = Math.sin(o.t * Math.PI) * amp(0.2) * (x < x0 ? -1 : 1); },
      onComplete: () => { this.rotation = 0; this.flutua.updateTo('y', this.y - amp(14), true); this.flutua.resume(); aoChegar?.(); } });
  }
  pousar(x: number, y: number, aoPousar?: () => void) {
    this.voar(x, y, () => { this.pousada = true; this.flutua.pause(); this.scene.tweens.add({ targets: this, y: y + 6, duration: 200, yoyo: true }); aoPousar?.(); }, 900);
  }
  olharPara(x: number) { this.scaleX = Math.abs(this.scaleX) * (x < this.x ? 1 : -1); }
}

/** Borboleta da abertura: dorme no sino, acorda no primeiro toque e volta no último acorde. */
export class Borboleta extends Phaser.GameObjects.Container {
  private asas: Phaser.GameObjects.Image[];
  private bater: Phaser.Tweens.Tween;
  constructor(cena: Phaser.Scene, x: number, y: number, escala = 1) {
    super(cena, x, y);
    P.borboleta(cena);
    const e = cena.add.image(0, 0, 'borboleta-asa').setOrigin(0.05, 0.5).setFlipX(true).setX(4);
    const d = cena.add.image(0, 0, 'borboleta-asa').setOrigin(0.05, 0.5).setX(-4);
    e.setOrigin(0.95, 0.5);
    this.asas = [e, d];
    this.add([e, d, cena.add.image(0, 0, 'borboleta-corpo').setScale(0.8)]);
    this.setScale(escala);
    cena.add.existing(this);
    this.bater = cena.tweens.add({ targets: this.asas, scaleX: 0.25, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }
  acordar() { this.bater.stop(); this.bater = this.scene.tweens.add({ targets: this.asas, scaleX: 0.2, duration: 90, yoyo: true, repeat: -1 }); }
  dormir() { this.bater.stop(); this.asas.forEach((a) => (a.scaleX = 1)); this.bater = this.scene.tweens.add({ targets: this.asas, scaleX: 0.6, duration: 1800, yoyo: true, repeat: -1 }); }
  voarPara(x: number, y: number, dur = 2000, aoChegar?: () => void) {
    const x0 = this.x, y0 = this.y, o = { t: 0 };
    this.scene.tweens.add({ targets: o, t: 1, duration: dur, ease: 'Sine.inOut',
      onUpdate: () => this.setPosition(x0 + (x - x0) * o.t, y0 + (y - y0) * o.t + Math.sin(o.t * Math.PI * 4) * 30 * (1 - o.t)),
      onComplete: () => aoChegar?.() });
  }

}

/** Flor com caule que dobra, abre pétalas e canta. */
export class Flor extends Phaser.GameObjects.Container {
  cor: P.CorFlor;
  aberta = false;
  cabeca: Phaser.GameObjects.Image;
  private caule: Phaser.GameObjects.Image;
  private aura: Phaser.GameObjects.Image;
  constructor(cena: Phaser.Scene, x: number, y: number, cor: P.CorFlor, escala = 1) {
    super(cena, x, y);
    this.cor = cor;
    P.flor(cena, cor, false); P.flor(cena, cor, true); P.caule(cena);
    this.aura = cena.add.image(0, -300, P.brilho(cena)).setScale(3.2).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
    this.caule = cena.add.image(0, 0, 'caule').setOrigin(0.5, 1);
    this.cabeca = cena.add.image(0, -320, `flor-${cor}-f`);
    this.add([cena.add.image(0, 0, P.sombraContato(cena)).setScale(0.9), this.aura, this.caule, this.cabeca]);
    this.setScale(escala);
    cena.add.existing(this);
    cena.tweens.add({ targets: this, rotation: { from: -amp(0.03), to: amp(0.03) }, duration: 2000 + Math.random() * 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }
  /** Dobra pelo caule e balança (resposta imediata ao toque). */
  dobrar() {
    this.scene.tweens.add({ targets: this.cabeca, scaleY: 0.88, scaleX: 1.08, duration: 90, yoyo: true });
    this.scene.tweens.add({ targets: this, rotation: amp(0.14), duration: 140, yoyo: true, ease: 'Sine.out' });
  }
  abrir() {
    this.aberta = true;
    this.cabeca.setTexture(`flor-${this.cor}-a`);
    this.cabeca.setScale(0.7);
    this.scene.tweens.add({ targets: this.cabeca, scale: 1, duration: 500, ease: 'Back.out' });
    this.scene.tweens.add({ targets: this.aura, alpha: { from: 0.9, to: 0.35 }, duration: 900 });
  }
  destacar(sim: boolean) { this.scene.tweens.add({ targets: this.aura, alpha: sim ? 0.55 : this.aberta ? 0.35 : 0, duration: 300 }); }
  get topo() { return { x: this.x, y: this.y - 320 * this.scaleY }; }
}
