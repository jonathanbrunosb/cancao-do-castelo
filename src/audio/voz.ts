import { ELENCO } from '../content/elenco';
import { fala, type Fala } from '../content/pt-BR/falas';
import { audio, diagnostico } from './motor';

type Ouvinte = (f: Fala | null) => void;

/**
 * Narração: toca o arquivo local gravado/gerado; se faltar, usa a voz pt-BR do aparelho;
 * se não houver voz instalada, mantém só a legenda pelo tempo de leitura.
 * Só uma fala por vez; falas antigas são canceladas ao sair da cena.
 */
export class Narrador {
  private buffers = new Map<string, AudioBuffer | null>();
  private fonte: AudioBufferSourceNode | null = null;
  private token = 0;
  private fim: (() => void) | null = null;
  private timer = 0;
  atual: Fala | null = null;
  ouvintes: Ouvinte[] = [];
  /** Força o caminho sem arquivos (teste "sem voz instalada"). */
  semArquivos = new URLSearchParams(location.search).has('semvoz');
  velocidade = 1;
  /** Falas que não carregaram (diagnóstico na área do adulto). */
  falhas = new Map<string, string>();
  get carregadas(): number { return [...this.buffers.values()].filter(Boolean).length; }

  async precarregar(ids: string[]): Promise<void> {
    if (!audio.ctx || this.semArquivos) return;
    await Promise.all(ids.map((id) => this.carregar(fala(id))));
  }
  private async carregar(f: Fala): Promise<AudioBuffer | null> {
    if (this.buffers.has(f.id)) return this.buffers.get(f.id) ?? null;
    if (!audio.ctx || this.semArquivos) return null;
    try {
      const r = await fetch(f.audio);
      if (!r.ok) throw new Error(String(r.status));
      const b = await audio.ctx.decodeAudioData(await r.arrayBuffer());
      this.buffers.set(f.id, b);
      this.falhas.delete(f.id);
      return b;
    } catch (e) {
      this.falhas.set(f.id, String(e));
      return null; // tenta de novo na próxima vez
    }
  }

  private avisar(f: Fala | null) { this.atual = f; this.ouvintes.forEach((o) => o(f)); }

  /** Fala e resolve ao terminar (ou ao ser cancelada). */
  async dizer(id: string): Promise<boolean> {
    this.parar();
    const meu = ++this.token;
    const f = fala(id);
    diagnostico.falas.push(id);
    this.avisar(f);
    audio.abaixarMusica(true);
    const buf = await this.carregar(f);
    const tocando = buf ? await audio.esperarPronto() : false;
    if (meu !== this.token) return false;
    const ok = await new Promise<boolean>((resolve) => {
      this.fim = () => resolve(false);
      const terminar = () => { if (meu === this.token) resolve(true); };
      diagnostico.vozesAtivas++; diagnostico.maxVozesSimultaneas = Math.max(diagnostico.maxVozesSimultaneas, diagnostico.vozesAtivas);
      const liberar = () => { diagnostico.vozesAtivas = Math.max(0, diagnostico.vozesAtivas - 1); };
      if (buf && tocando && audio.ctx && audio.volume > 0) {
        const s = audio.ctx.createBufferSource();
        s.buffer = buf; s.playbackRate.value = this.velocidade; s.connect(audio.voz);
        s.onended = () => { liberar(); terminar(); };
        this.fonte = s; s.start();
        return;
      }
      const synth = window.speechSynthesis ?? null;
      const vozes = synth?.getVoices().filter((v) => v.lang.toLowerCase().startsWith('pt')) ?? [];
      if (synth && vozes.length && audio.volume > 0 && !this.semArquivos) {
        const u = new SpeechSynthesisUtterance(f.texto);
        u.voice = vozes.find((v) => v.lang === 'pt-BR') ?? vozes[0];
        u.lang = 'pt-BR'; u.pitch = ELENCO[f.quem].voz.reserva.pitch; u.rate = ELENCO[f.quem].voz.reserva.rate * this.velocidade;
        u.volume = audio.volume;
        u.onend = u.onerror = () => { liberar(); terminar(); };
        synth.speak(u);
        return;
      }
      // Sem voz: legenda pelo tempo de leitura aproximado.
      this.timer = window.setTimeout(() => { liberar(); terminar(); }, (900 + f.texto.length * 55) / this.velocidade);
    });
    if (meu === this.token) { this.avisar(null); audio.abaixarMusica(false); this.fonte = null; }
    return ok;
  }

  /** Cancela a fala atual e qualquer roteiro em andamento. */
  cancelar(): void { this.sessao++; this.parar(); }

  private sessao = 0;
  private parar(): void {
    this.token++;
    if (this.fonte) { try { this.fonte.onended = null; this.fonte.stop(); } catch { /* já parou */ } this.fonte = null; diagnostico.vozesAtivas = Math.max(0, diagnostico.vozesAtivas - 1); }
    window.speechSynthesis?.cancel();
    if (this.timer) { clearTimeout(this.timer); this.timer = 0; if (diagnostico.vozesAtivas > 0) diagnostico.vozesAtivas--; }
    const f = this.fim; this.fim = null; f?.();
    if (this.atual) { this.avisar(null); audio.abaixarMusica(false); }
  }

  /** Roteiro em sequência; interrompe se o token mudar (criança agiu). */
  async roteiro(ids: string[], entre?: (id: string) => void): Promise<boolean> {
    const s = this.sessao;
    for (const id of ids) {
      if (s !== this.sessao) return false;
      entre?.(id);
      const ok = await this.dizer(id);
      if (!ok || s !== this.sessao) return false;
    }
    return true;
  }
}

export const narrador = new Narrador();
