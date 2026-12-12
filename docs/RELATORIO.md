# Relatório da versão 0.3 — 12/12/2026

## O que mudou em relação à 0.2

| Pedido | Feito |
|---|---|
| Voz robotizada → mais humana | As falas deixaram de usar a voz do navegador. São 42 MP3 locais gerados com TTS neural (Piper) e tom/ritmo próprios por personagem. A voz do aparelho só entra se faltar arquivo |
| Melhorar a jogabilidade | Reescrito em Phaser 3: alvos ≥ 64 px, ajuda em 3 níveis com mão-guia, toque **ou** arraste, teclado, música que nasce das escolhas da criança, save a cada ação, PWA offline |
| Pesquisar repositórios no GitHub | `docs/PESQUISA.md` |
| Ultron para testar e validar | Agente em `.claude/agents/ultron.md`; parecer completo em `docs/qa/ultron-2026-12-12.md` (seção abaixo) |
| Preservar o trabalho existente | Versão 0.2 inteira em `legado/` |

## Comandos executados e resultado

| Comando | Resultado |
|---|---|
| `npm run build` (tsc estrito + Vite) | OK; PWA com 72 arquivos em cache (4,9 MB) |
| `npm test` | 20/20 testes unitários |
| `npm run test:e2e` | 25/25 verificações; 4 partidas completas só com toques, sem áudio e sem arrastar |
| `npm run test:qa` (casos do Ultron) | 63/63 no navegador + 42/42 vozes conferidas + música + offline |
| `REAL=1 SO=1366 npm run test:e2e` | Nível 3 completo em velocidade normal com os MP3 de verdade: 47 toques, 139 s, nenhuma fala sobreposta, nenhum erro |

Ambiente: Node 22.23, npm 10.9, Playwright 1.63, Chromium 1243 (headless), Linux.

### Testado no navegador (automatizado, Chromium)

- Nível 1 em 390×844 (toque), nível 2 em 844×390 (toque), nível 3 em 1366×768 (mouse), nível 1 explorando em 1024×768; capturas de todas as cenas em `artifacts/e2e/<execução>/`.
- Alvos ≥ 64 px CSS, sem sobreposição e dentro da tela em todas as cenas.
- Sair no meio da ponte e voltar mantém as peças encaixadas; toques rápidos no mesmo patinho contam uma vez.
- Nunca duas falas ao mesmo tempo; no máximo um loop musical; nenhum erro no console.
- Aparelho sem voz instalada (`speechSynthesis` ausente): o jogo segue com legenda.
- Duas partidas com improvisos diferentes no bosque geram músicas diferentes (`artifacts/e2e/musicas.json`).
- Depois dos créditos o palco volta à festa e os 4 instrumentos respondem.
- Abre sem rede: depois do primeiro acesso o servidor é desligado e o jogo recarrega pelo service worker.

### Precisa de aparelho físico

- Latência do toque e do som em celular e tablet reais; volume e clareza no alto-falante.
- Desbloqueio de áudio no iPhone/iPad (Safari exige um toque; o jogo pede o primeiro toque na borboleta).
- Instalação como app (PWA) e retomada após trocar de app ou bloquear a tela.
- Desempenho em aparelho de entrada (memória com 3,3 MB de arte e WebGL).

### Precisa de observação com a família

- Se a criança entende as falas sintéticas e se as vozes agradam (ninguém ouviu ainda com crianças).
- Tempo de atenção por fase, frustração nos níveis 2 e 3, sustos com sons ou movimentos.
- Se 6 s e 12 s são bons tempos para a ajuda.

## Limitações e itens provisórios

1. **Voz**: é síntese de uma única voz masculina adulta (`edresson`), alterada em tom para cada personagem. Fica melhor que a do navegador, mas ainda não soa como criança. Caminhos: gravar vozes humanas com `docs/ROTEIRO.md` (recomendado) ou regenerar com vozes melhores (`faber`) quando houver acesso ao Hugging Face.
2. **Arte**: fundos das fases (jardim, ponte, lago, bosque, salão) são procedurais porque as ilustrações da 0.2 trazem as crianças desenhadas. Com fundos limpos, entram no lugar.
3. **Passeios extras da 0.2** (Barco dos Pares e Balão das Nuvens) ainda não foram portados; continuam jogáveis em `legado/`.
4. **Nome**: a especificação usa Theo; a 0.2 usava Theo. O jogo segue a especificação.
5. **Mapa em retrato** ocupa 66% da altura; há faixas de céu e grama acima e abaixo.
6. A suíte principal roda com velocidade 6× (`?rapido`) e sem arquivos de voz (`?semvoz`). Em velocidade normal com as vozes foi feita uma partida (nível 3, 1366×768); o robô toca assim que pode, então 139 s é o mínimo, não o tempo de uma criança.

## Correções encontradas durante a validação

- Câmera do mapa travava com nome de curva inválido (`Sine.inOut`).
- Aparelho sem `speechSynthesis` derrubava o jogo.
- No lago, alvos de patinhos se sobrepunham e o toque ia para o vizinho.
- Na ponte (nível 3), tocar uma peça arrastável a devolvia ao rio.
- No mapa em retrato, o próximo destino ficava fora da tela.
- Em velocidade normal, patinhos nadando cruzavam outros alvos; agora o alvo só volta quando o patinho chega.
- **Offline não funcionava**: a lista de cache tinha os MP3 duplicados e o service worker falhava ao instalar. O primeiro teste passava por engano porque outro servidor continuava no ar; o teste agora confere que o servidor caiu.

## Parecer do Ultron e o que foi feito

O Ultron rodou de forma independente (sem ver minhas conclusões) e recomendou **não liberar** como app offline. Os 10 defeitos foram corrigidos e as checagens dele foram reexecutadas: 63/63.

| ID | Defeito | Correção |
|---|---|---|
| CC-001 | Offline quebrado (MP3 duplicados no cache; `vale.jpg` fora do cache) | `vite.config.ts`: sem `includeAssets` duplicado, `jpg` no cache, runtime do Workbox embutido |
| CC-002 | Teste offline passava por engano (servidor órfão) | O teste derruba o grupo de processos e confere que o servidor caiu |
| CC-003 | Save com progresso parcial inválido travava a fase | `validarObjetivos` em `save.ts` limpa cada fase; teste unitário novo |
| CC-004 | Bibi cobria a flor vermelha ao retomar o jardim | Bibi começa no alto |
| CC-005 | Painel do adulto ficava órfão; clique atravessava | Painel fecha junto com a pausa (Esc, Enter, "Ouvir"); cliques bloqueados por 400 ms |
| CC-006 | Voltar à aba com a pausa aberta religava o som | Só retoma se não houver pausa |
| CC-007 | Movimento reduzido do sistema ignorado em save antigo | Preferência do sistema lida sempre |
| CC-008 | Ouvintes acumulavam a cada visita | Removidos ao sair da cena |
| CC-009 | Gancho de teste preso na pausa | Cena retomada reexpõe o gancho |
| CC-010 | Toque na flor crescendo não contava | Flor nasce a 50% do tamanho, já tocável |
