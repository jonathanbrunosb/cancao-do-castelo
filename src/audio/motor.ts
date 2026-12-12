import { BPM, colcheia, compor, PASSOS, type Instrumento, type Nota } from './composicao';
import type { Motivos } from '../state/save';

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** Contadores para os testes de navegador (áudio duplicado, falas simultâneas). */
export const diagnostico = { vozesAtivas: 0, maxVozesSimultaneas: 0, loopsAtivos: 0, maxLoops: 0, notas: 0, falas: [] as string[] };

/**
 * Motor de áudio em Web Audio puro (sem serviços remotos).
 * Instrumentos sintetizados localmente; música abaixa durante as falas.
 */
export class MotorAudio {
  ctx: AudioContext | null = null;
  private mestre!: GainNode;
  musica!: GainNode;
  voz!: GainNode;
  private efeitos!: GainNode;
  private ruido!: AudioBuffer;
  volume = 0.8;
  private loop: { camadas: Set<Instrumento>; motivos: Motivos; bpm: number; passo: number; proximo: number; inicio: number; timer: number; pendentes: Map<Instrumento, number>; aoPasso?: (p: number, n: Nota[]) => void } | null = null;

  /** Precisa ser chamado dentro de um gesto do usuário (primeiro toque). */
  desbloquear(): void {
    if (!this.ctx) {
      const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!C) return;
      this.ctx = new C();
      this.mestre = this.ctx.createGain();
      this.mestre.gain.value = this.volume;
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 3;
      this.mestre.connect(comp).connect(this.ctx.destination);
      this.musica = this.ctx.createGain(); this.musica.gain.value = 0.8; this.musica.connect(this.mestre);
      this.voz = this.ctx.createGain(); this.voz.gain.value = 1; this.voz.connect(this.mestre);
      this.efeitos = this.ctx.createGain(); this.efeitos.gain.value = 0.9; this.efeitos.connect(this.mestre);
      this.ruido = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const d = this.ruido.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    // iPhone/iPad: sem isto o som do jogo some com a chave de silencioso ligada.
    try { const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (s) s.type = 'playback'; } catch { /* sem suporte */ }
    if (this.ctx.state !== 'running') {
      void this.ctx.resume().catch(() => undefined);
      // Um buffer mudo tocado dentro do gesto destrava o áudio no Safari.
      try { const b = this.ctx.createBufferSource(); b.buffer = this.ctx.createBuffer(1, 1, 22050); b.connect(this.ctx.destination); b.start(0); } catch { /* ignora */ }
    }
  }

  /** Espera o contexto rodar (até `ms`); devolve se está tocando. */
  async esperarPronto(ms = 400): Promise<boolean> {
    if (!this.ctx) return false;
    if (this.ctx.state === 'running') return true;
    try { await Promise.race([this.ctx.resume(), new Promise((r) => setTimeout(r, ms))]); } catch { /* bloqueado */ }
    return (this.ctx.state as AudioContextState) === 'running'; // o estado muda depois do await
  }

  get pronto(): boolean { return !!this.ctx && this.ctx.state === 'running'; }
  get agora(): number { return this.ctx ? this.ctx.currentTime : 0; }

  setVolume(v: number): void {
    this.volume = v;
    if (this.ctx) this.mestre.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  suspender(): void { if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend(); }
  retomar(): void {
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume().then(() => {
      // Evita rajada de notas acumuladas: o loop recomeça do próximo pulso.
      if (this.loop && this.ctx) this.loop.proximo = Math.max(this.loop.proximo, this.ctx.currentTime + 0.05);
    });
  }

  /** Abaixa a música durante as falas. */
  abaixarMusica(sim: boolean): void {
    if (!this.ctx) return;
    this.musica.gain.setTargetAtTime(sim ? 0.3 : 0.8, this.ctx.currentTime, 0.12);
  }

  // ---------- instrumentos ----------
  tocar(inst: Instrumento, midi: number, quando = 0, vel = 0.8): void {
    if (!this.ctx) return;
    const t = Math.max(this.ctx.currentTime, quando || this.ctx.currentTime);
    diagnostico.notas++;
    const destino = this.musica;
    switch (inst) {
      case 'sino': this.sino(midi, t, vel, destino); break;
      case 'madeira': this.madeira(midi, t, vel, destino); break;
      case 'agua': this.gota(midi, t, vel, destino); break;
      case 'cogumelo': this.cogumelo(midi, t, vel, destino); break;
      case 'base': this.base(midi, t, vel, destino); break;
    }
  }
  /** Resposta imediata a um toque (canal de efeitos, não abaixa com a fala). */
  resposta(inst: Instrumento, midi: number, vel = 0.8): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.005;
    const d = this.efeitos;
    if (inst === 'sino') this.sino(midi, t, vel, d);
    else if (inst === 'madeira') this.madeira(midi, t, vel, d);
    else if (inst === 'agua') this.gota(midi, t, vel, d);
    else if (inst === 'cogumelo') this.cogumelo(midi, t, vel, d);
  }

  private env(t: number, pico: number, ataque: number, queda: number, dest: AudioNode): GainNode {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pico), t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + queda);
    g.connect(dest);
    return g;
  }
  private osc(tipo: OscillatorType, f: number, t: number, dur: number, dest: AudioNode): OscillatorNode {
    const o = this.ctx!.createOscillator();
    o.type = tipo; o.frequency.setValueAtTime(f, t);
    o.connect(dest); o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  private sino(m: number, t: number, v: number, d: AudioNode): void {
    const f = hz(m);
    [[1, 1, 1.6], [2.76, 0.35, 0.9], [5.4, 0.18, 0.5], [0.5, 0.15, 1.2]].forEach(([r, a, q]) => {
      this.osc('sine', f * r, t, q + 0.02, this.env(t, v * a * 0.28, 0.004, q, d));
    });
  }
  private madeira(m: number, t: number, v: number, d: AudioNode): void {
    const f = hz(m);
    this.osc('sine', f, t, 0.5, this.env(t, v * 0.4, 0.002, 0.45, d));
    this.osc('sine', f * 3.93, t, 0.12, this.env(t, v * 0.12, 0.001, 0.1, d));
    const n = this.ctx!.createBufferSource(); n.buffer = this.ruido;
    const bp = this.ctx!.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3;
    n.connect(bp).connect(this.env(t, v * 0.2, 0.001, 0.04, d)); n.start(t); n.stop(t + 0.06);
  }
  private gota(m: number, t: number, v: number, d: AudioNode): void {
    const f = hz(m - 12);
    const o = this.osc('sine', f, t, 0.25, this.env(t, v * 0.35, 0.003, 0.2, d));
    o.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.08);
  }
  private cogumelo(m: number, t: number, v: number, d: AudioNode): void {
    const f = hz(m);
    const lp = this.ctx!.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 6, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.4);
    lp.connect(this.env(t, v * 0.35, 0.02, 0.55, d));
    this.osc('triangle', f, t, 0.6, lp);
    this.osc('sine', f * 2, t, 0.3, this.env(t, v * 0.08, 0.01, 0.25, d));
  }
  private base(m: number, t: number, v: number, d: AudioNode): void {
    const f = hz(m);
    this.osc('sine', f, t, 1.6, this.env(t, v * 0.25, 0.08, 1.4, d));
    this.osc('triangle', f * 1.5, t, 1.6, this.env(t, v * 0.06, 0.2, 1.2, d));
  }

  // ---------- efeitos ----------
  efeito(nome: 'quá' | 'ondinha' | 'folha' | 'brilho' | 'encaixe-errado' | 'passo' | 'voo' | 'acordar'): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.005, d = this.efeitos, c = this.ctx;
    if (nome === 'quá') {
      const o = this.osc('sawtooth', 520, t, 0.22, (() => { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 4; f.connect(this.env(t, 0.35, 0.01, 0.2, d)); return f; })());
      o.frequency.exponentialRampToValueAtTime(330, t + 0.2);
    } else if (nome === 'ondinha' || nome === 'folha' || nome === 'voo') {
      const n = c.createBufferSource(); n.buffer = this.ruido;
      const f = c.createBiquadFilter(); f.type = nome === 'folha' ? 'highpass' : 'bandpass';
      f.frequency.setValueAtTime(nome === 'ondinha' ? 600 : 2500, t); f.frequency.exponentialRampToValueAtTime(nome === 'ondinha' ? 1400 : 900, t + 0.3);
      n.connect(f).connect(this.env(t, 0.12, 0.03, 0.3, d)); n.start(t); n.stop(t + 0.4);
    } else if (nome === 'brilho' || nome === 'acordar') {
      [86, 90, 93, 98].forEach((m, i) => this.osc('sine', hz(m), t + i * 0.06, 0.3, this.env(t + i * 0.06, 0.08, 0.005, 0.28, d)));
    } else if (nome === 'encaixe-errado') {
      const o = this.osc('sine', 300, t, 0.35, this.env(t, 0.15, 0.02, 0.3, d)); o.frequency.exponentialRampToValueAtTime(220, t + 0.3);
    } else if (nome === 'passo') {
      this.osc('sine', 140, t, 0.08, this.env(t, 0.06, 0.003, 0.06, d));
    }
  }

  // ---------- loop musical ----------
  iniciarLoop(motivos: Motivos, camadas: Instrumento[], bpm = BPM, aoPasso?: (p: number, n: Nota[]) => void): void {
    this.pararLoop();
    if (!this.ctx) return;
    const inicio = this.ctx.currentTime + 0.1;
    this.loop = { camadas: new Set(camadas), motivos, bpm, passo: 0, proximo: inicio, inicio, timer: 0, pendentes: new Map(), aoPasso };
    diagnostico.loopsAtivos++; diagnostico.maxLoops = Math.max(diagnostico.maxLoops, diagnostico.loopsAtivos);
    const agendar = () => {
      const L = this.loop; if (!L || !this.ctx) return;
      while (L.proximo < this.ctx.currentTime + 0.12) {
        const ativas = [...L.camadas].filter((c) => { const desde = L.pendentes.get(c); return desde === undefined || desde <= L.proximo + 1e-4; });
        const notas = compor(L.motivos, ativas).filter((n) => n.passo === L.passo);
        notas.forEach((n) => this.tocar(n.inst, n.midi, L.proximo, n.vel));
        const passo = L.passo, quando = L.proximo;
        if (L.aoPasso) { const atraso = Math.max(0, (quando - this.ctx.currentTime) * 1000); window.setTimeout(() => L.aoPasso?.(passo, notas), atraso); }
        L.proximo += colcheia(L.bpm);
        L.passo = (L.passo + 1) % PASSOS;
      }
    };
    this.loop.timer = window.setInterval(agendar, 25);
    agendar();
  }
  /** Liga uma camada no próximo pulso (semínima), sem quebrar o ritmo. */
  ligarCamada(c: Instrumento): void {
    const L = this.loop; if (!L || !this.ctx) return;
    const pulso = colcheia(L.bpm) * 2;
    let t = L.proximo; const passoNoPulso = L.passo % 2; if (passoNoPulso) t += colcheia(L.bpm);
    if (t < this.ctx.currentTime) t += pulso;
    L.pendentes.set(c, t); L.camadas.add(c);
  }
  desligarCamada(c: Instrumento): void { this.loop?.camadas.delete(c); this.loop?.pendentes.delete(c); }
  camadasAtivas(): Instrumento[] { return this.loop ? [...this.loop.camadas] : []; }
  setBpm(bpm: number): void { if (this.loop) this.loop.bpm = bpm; }
  setMotivos(m: Motivos): void { if (this.loop) this.loop.motivos = m; }
  pararLoop(): void {
    if (this.loop) { clearInterval(this.loop.timer); this.loop = null; diagnostico.loopsAtivos--; }
  }
  /** Acorde final em ré maior. */
  acordeFinal(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.02;
    [62, 66, 69, 74, 78].forEach((m, i) => this.sino(m, t + i * 0.03, 0.6, this.musica));
    this.base(38, t, 0.7, this.musica);
  }
}

export const audio = new MotorAudio();
