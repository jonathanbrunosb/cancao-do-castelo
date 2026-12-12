import { ELENCO } from '../content/elenco';
import { NOME_NIVEL, type Nivel } from '../content/dificuldade';
import type { Fala } from '../content/pt-BR/falas';
import { audio } from '../audio/motor';
import { narrador } from '../audio/voz';
import { G } from './global';

/** Camada HTML sobre o canvas: legendas (para adultos) e área adulta. */
const estilo = document.createElement('style');
estilo.textContent = `
#legenda{position:fixed;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);max-width:min(90vw,900px);padding:10px 18px 10px 54px;border-radius:22px;background:rgba(255,250,240,.92);box-shadow:0 4px 14px rgba(80,40,0,.25);font:600 clamp(16px,2.4vmin,26px)/1.3 system-ui,sans-serif;color:#4a2a10;pointer-events:none;opacity:0;transition:opacity .2s;z-index:5}
#legenda.on{opacity:1}
#legenda i{position:absolute;left:12px;top:50%;width:32px;height:32px;margin-top:-16px;border-radius:50%}
#adulto{position:fixed;inset:0;display:none;place-items:center;background:rgba(40,20,0,.55);z-index:10;font:16px system-ui,sans-serif}
#adulto.on{display:grid}
#adulto form{background:#fffaf0;border-radius:20px;padding:22px 26px;width:min(92vw,460px);max-height:90vh;overflow:auto;color:#3a2410;box-shadow:0 10px 40px rgba(0,0,0,.3)}
#adulto .cred{font-size:12px;opacity:.7;margin-top:14px}
#adulto h2{margin:0 0 6px;font-size:22px}#adulto p{margin:4px 0 14px;font-size:14px;color:#6a4a2a}
#adulto label{display:flex;align-items:center;gap:10px;margin:12px 0;min-height:44px}
#adulto input[type=range]{flex:1;min-height:44px}
#adulto input[type=checkbox]{width:28px;height:28px}
#adulto fieldset{border:1px solid #e0cfb0;border-radius:12px;margin:12px 0}
#adulto button{min-height:48px;padding:0 18px;border-radius:14px;border:0;font:600 16px system-ui;background:#2f5fb3;color:#fff;margin:6px 6px 0 0}
#adulto button.sec{background:#e9dcc4;color:#3a2410}
`;
document.head.appendChild(estilo);

const legenda = document.createElement('div');
legenda.id = 'legenda'; legenda.setAttribute('aria-live', 'polite');
document.body.appendChild(legenda);

export function mostrarLegenda(f: Fala | null) {
  if (!f || !G.save.dados.prefs.legendas) { legenda.classList.remove('on'); return; }
  const p = ELENCO[f.quem];
  legenda.innerHTML = `<i style="background:#${p.cor.toString(16).padStart(6, '0')}"></i>${p.nome ? `<b>${p.nome}:</b> ` : ''}${f.texto}`;
  legenda.classList.add('on');
}
narrador.ouvintes.push(mostrarLegenda);

const painel = document.createElement('div');
painel.id = 'adulto';
document.body.appendChild(painel);

/** Área adulta: volume, legendas, movimento reduzido, nível de ajuda e ouvir a música salva. */
export function abrirAreaAdulta(aoFechar: () => void, ouvirMusica: () => void) {
  const s = G.save.dados;
  painel.innerHTML = `<form role="dialog" aria-modal="true" aria-label="Área do adulto">
    <h2>Área do adulto</h2>
    <p>Ajustes da família. Mudar a ajuda não apaga a aventura.</p>
    <label>Volume <input type="range" name="volume" min="0" max="1" step="0.05" value="${s.prefs.volume}"></label>
    <label><input type="checkbox" name="legendas" ${s.prefs.legendas ? 'checked' : ''}> Legendas das falas</label>
    <label><input type="checkbox" name="mov" ${s.prefs.movimentoReduzido ? 'checked' : ''}> Movimento reduzido</label>
    <fieldset><legend>Nível de ajuda</legend>
      ${([1, 2, 3] as Nivel[]).map((n) => `<label><input type="radio" name="nivel" value="${n}" ${s.ajuda === n ? 'checked' : ''}> ${NOME_NIVEL[n]}</label>`).join('')}
    </fieldset>
    <button type="button" class="sec" data-testar>Testar a voz</button>
    <p class="cred" data-som></p>
    ${s.musicaSalva ? '<button type="button" class="sec" data-ouvir>Ouvir a nossa música</button>' : ''}
    <button type="submit">Voltar para o jogo</button>
    <p class="cred">Vozes sintéticas originais geradas com Piper (MIT) a partir do modelo "edresson", TTS-Portuguese-Corpus, Edresson Casanova et al., CC BY 4.0. Sem coleta de dados.</p>
  </form>`;
  painel.classList.add('on');
  const form = painel.querySelector('form')!;
  form.addEventListener('input', () => {
    const fd = new FormData(form);
    s.prefs.volume = Number(fd.get('volume')); audio.setVolume(s.prefs.volume);
    s.prefs.legendas = fd.get('legendas') === 'on';
    s.prefs.movimentoReduzido = fd.get('mov') === 'on';
    s.ajuda = Number(fd.get('nivel')) as Nivel;
    G.save.salvar();
  });
  const som = painel.querySelector('[data-som]') as HTMLElement;
  const estado = () => { som.textContent = `Som: ${audio.ctx?.state ?? 'desligado'} · volume ${Math.round(s.prefs.volume * 100)}% · vozes prontas: ${narrador.carregadas}${narrador.falhas.size ? ` · falharam: ${narrador.falhas.size} (${[...narrador.falhas.values()][0]})` : ''}`; };
  estado();
  painel.querySelector('[data-testar]')?.addEventListener('click', () => {
    audio.desbloquear(); audio.retomar();
    if (s.prefs.volume === 0) { s.prefs.volume = 0.8; audio.setVolume(0.8); (form.querySelector('[name=volume]') as HTMLInputElement).value = '0.8'; G.save.salvar(); }
    void narrador.dizer('intro-4').then(estado); setTimeout(estado, 1500);
  });
  painel.querySelector('[data-ouvir]')?.addEventListener('click', () => { fecharAreaAdulta(); ouvirMusica(); });
  form.addEventListener('submit', (e) => { e.preventDefault(); fecharAreaAdulta(); aoFechar(); });
  form.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); fecharAreaAdulta(); aoFechar(); } });
  (form.querySelector('input') as HTMLInputElement | null)?.focus();
}
export const areaAdultaAberta = () => painel.classList.contains('on');
let fechouEm = 0;
export function fecharAreaAdulta() { if (areaAdultaAberta()) { painel.classList.remove('on'); fechouEm = performance.now(); } }
/** Painel aberto ou recém-fechado: o clique no botão não atravessa para o jogo. */
export const areaAdultaBloqueia = () => areaAdultaAberta() || performance.now() - fechouEm < 400;
