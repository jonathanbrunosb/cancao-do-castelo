import Phaser from 'phaser';
import { areaAdultaBloqueia } from '../ui';

export interface Alvo {
  id: string;
  obj: Phaser.GameObjects.GameObject & Phaser.GameObjects.Components.Transform;
  acao: () => void;
  raio: number; // raio da área de toque em px do jogo
  ativo: boolean;
}

/** Tamanho mínimo de alvo: 64 px CSS. Convertido para px do jogo conforme a escala atual. */
export function raioMinimo(cena: Phaser.Scene): number {
  const esc = cena.scale.displayScale.x || 1; // px do jogo por px CSS
  return Math.ceil((72 / 2) * esc);
}

/**
 * Registro dos objetos tocáveis da cena: toque, mouse e teclado (Tab/setas + Enter/Espaço),
 * com foco visível e proteção contra toques duplicados.
 */
export class Alvos {
  lista: Alvo[] = [];
  private foco = -1;
  private anel: Phaser.GameObjects.Image;
  bloqueado = false;
  private ultimoToque = new Map<string, number>();

  constructor(private cena: Phaser.Scene) {
    this.anel = cena.add.image(0, 0, 'anel-foco').setDepth(9000).setVisible(false);
    cena.tweens.add({ targets: this.anel, angle: 360, duration: 6000, repeat: -1 });
    const kb = cena.input.keyboard;
    if (kb) {
      kb.on('keydown-TAB', (e: KeyboardEvent) => { e.preventDefault(); this.mover(e.shiftKey ? -1 : 1); });
      kb.on('keydown-RIGHT', () => this.mover(1)); kb.on('keydown-DOWN', () => this.mover(1));
      kb.on('keydown-LEFT', () => this.mover(-1)); kb.on('keydown-UP', () => this.mover(-1));
      const ativar = (e: KeyboardEvent) => { e.preventDefault(); const a = this.ativos()[this.foco]; if (a) this.disparar(a); };
      kb.on('keydown-ENTER', ativar); kb.on('keydown-SPACE', ativar);
    }
    const seguir = () => this.seguirFoco();
    cena.events.on('update', seguir);
    cena.events.once('shutdown', () => cena.events.off('update', seguir));
  }

  ativos(): Alvo[] { return this.lista.filter((a) => a.ativo && a.obj.active && (a.obj as unknown as { visible: boolean }).visible !== false); }

  add(id: string, obj: Alvo['obj'], acao: () => void, raio = 100): Alvo {
    this.remover(id);
    const a: Alvo = { id, obj, acao, raio, ativo: true };
    const r = Math.max(raio, raioMinimo(this.cena));
    const esc = Math.abs((obj as unknown as { scaleX: number }).scaleX || 1);
    const rl = r / esc;
    const io = obj as unknown as Phaser.GameObjects.Image;
    const ox = io.width !== undefined && io.displayOriginX !== undefined && !(obj instanceof Phaser.GameObjects.Container) ? io.displayOriginX : 0;
    const oy = io.height !== undefined && io.displayOriginY !== undefined && !(obj instanceof Phaser.GameObjects.Container) ? io.displayOriginY : 0;
    io.setInteractive({ hitArea: new Phaser.Geom.Circle(ox, oy, rl), hitAreaCallback: Phaser.Geom.Circle.Contains, useHandCursor: true });
    io.on('pointerdown', () => this.disparar(a));
    (a as Alvo & { rl: number; ox: number; oy: number }).rl = rl;
    this.lista.push(a);
    return a;
  }

  /** Move a área de toque (útil quando o desenho tem origem não central). */
  centrarEm(id: string, dx: number, dy: number) {
    const a = this.lista.find((x) => x.id === id); if (!a) return;
    const io = a.obj as unknown as Phaser.GameObjects.Image;
    const ha = io.input?.hitArea as Phaser.Geom.Circle | undefined;
    if (ha) { ha.x += dx; ha.y += dy; }
    (a as Alvo & { dx?: number; dy?: number }).dx = dx; (a as Alvo & { dx?: number; dy?: number }).dy = dy;
  }

  remover(id: string) {
    const i = this.lista.findIndex((a) => a.id === id);
    if (i >= 0) { const a = this.lista[i]; if (a.obj.active) (a.obj as unknown as Phaser.GameObjects.Image).disableInteractive(); this.lista.splice(i, 1); }
  }
  ativar(id: string, sim: boolean) {
    const a = this.lista.find((x) => x.id === id); if (!a) return;
    a.ativo = sim;
    const io = a.obj as unknown as Phaser.GameObjects.Image;
    if (io.input) io.input.enabled = sim;
  }

  disparar(a: Alvo) {
    if (this.bloqueado || !a.ativo || areaAdultaBloqueia()) return;
    const agora = performance.now();
    if (agora - (this.ultimoToque.get(a.id) ?? 0) < 220) return; // ignora toque duplo acidental
    this.ultimoToque.set(a.id, agora);
    a.acao();
  }

  private mover(d: number) {
    const at = this.ativos(); if (!at.length) return;
    this.foco = (this.foco + d + at.length) % at.length;
    this.anel.setVisible(true);
  }
  private seguirFoco() {
    const a = this.ativos()[this.foco];
    if (!a) { this.anel.setVisible(false); return; }
    const c = this.centro(a);
    this.anel.setPosition(c.x, c.y).setScale(Math.max(a.raio, raioMinimo(this.cena)) / 118);
  }

  centro(a: Alvo): { x: number; y: number } {
    const m = (a.obj as unknown as Phaser.GameObjects.Components.Transform).getWorldTransformMatrix?.();
    const io = a.obj as unknown as Phaser.GameObjects.Image;
    const ha = io.input?.hitArea as Phaser.Geom.Circle | undefined;
    const lx = ha ? ha.x - (io.displayOriginX ?? 0) * (a.obj instanceof Phaser.GameObjects.Container ? 0 : 1) : 0;
    const ly = ha ? ha.y - (io.displayOriginY ?? 0) * (a.obj instanceof Phaser.GameObjects.Container ? 0 : 1) : 0;
    if (m) { const p = m.transformPoint(lx, ly); return { x: p.x, y: p.y }; }
    return { x: a.obj.x, y: a.obj.y };
  }

  /** Para os testes de navegador: alvos ativos em px CSS da página. */
  emCss(): { id: string; x: number; y: number; d: number }[] {
    if (this.bloqueado) return [];
    const canvas = this.cena.game.canvas.getBoundingClientRect();
    const sx = canvas.width / this.cena.scale.width, sy = canvas.height / this.cena.scale.height;
    const visiveis: { id: string; x: number; y: number; d: number }[] = [];
    this.ativos().forEach((a) => {
      const c = this.centro(a);
      const r = Math.max(a.raio, raioMinimo(this.cena));
      const cam = this.cena.cameras.main;
      const fixo = (a.obj as unknown as { scrollFactorX: number }).scrollFactorX === 0;
      const x = fixo ? c.x : (c.x - cam.scrollX - cam.width / 2) * cam.zoom + cam.width / 2;
      const y = fixo ? c.y : (c.y - cam.scrollY - cam.height / 2) * cam.zoom + cam.height / 2;
      // Fora do quadro da câmera (mapa rolável em retrato): não dá para tocar agora, não entra na lista.
      if (x < 0 || y < 0 || x > this.cena.scale.width || y > this.cena.scale.height) return;
      visiveis.push({ id: a.id, x: canvas.left + x * sx, y: canvas.top + y * sy, d: 2 * r * sx * (fixo ? 1 : cam.zoom) });
    });
    return visiveis;
  }
}
