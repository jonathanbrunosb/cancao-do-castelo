import { AJUDA } from '../content/dificuldade';

export type EstadoAjuda = 'quieto' | 'olhar' | 'demonstrar';

/**
 * Ajuda progressiva sem interromper exploração:
 * 6 s sem ação relevante → Bibi olha para o alvo; 12 s → demonstra o gesto sem resolver.
 * Após 2 tentativas frustradas → aumenta a tolerância e simplifica uma ação.
 * Pistas faladas não se repetem a cada ciclo (no máximo uma vez por objetivo).
 */
export class Ajuda {
  private ultimo = 0;
  private falhas = 0;
  private falou = false;
  estado: EstadoAjuda = 'quieto';
  tolerancia = 1;
  simplificado = false;
  constructor(agora: number, private cfg = AJUDA) { this.ultimo = agora; }

  acaoRelevante(agora: number): void { this.ultimo = agora; this.estado = 'quieto'; }
  acerto(agora: number): void { this.falhas = 0; this.falou = false; this.acaoRelevante(agora); }
  falha(agora: number): boolean {
    this.falhas++;
    this.acaoRelevante(agora);
    if (this.falhas >= this.cfg.tentativasParaSimplificar && !this.simplificado) {
      this.simplificado = true;
      this.tolerancia = 1.8;
      return true;
    }
    return false;
  }
  /** Chamar a cada quadro. Devolve a mudança de estado, se houver. */
  tick(agora: number): EstadoAjuda | null {
    const ocioso = agora - this.ultimo;
    const novo: EstadoAjuda = ocioso >= this.cfg.demonstrarMs ? 'demonstrar' : ocioso >= this.cfg.olharMs ? 'olhar' : 'quieto';
    if (novo !== this.estado) {
      this.estado = novo;
      if (novo === 'demonstrar') this.ultimo = agora - this.cfg.olharMs; // volta a olhar e repete a demonstração em 6 s
      return novo;
    }
    return null;
  }
  /** A pista falada só toca uma vez por objetivo, para não atropelar a exploração livre. */
  podeFalar(): boolean { if (this.falou) return false; this.falou = true; return true; }
}
