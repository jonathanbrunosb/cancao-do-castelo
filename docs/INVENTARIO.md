# Inventário de arte e áudio

Tudo o que vai no pacote, com origem e licença. Nada de música comercial, gravação de terceiros ou voz clonada.

## Arte

| Arquivo | Origem | Licença / uso |
|---|---|---|
| `public/assets/arte/{gigi,joaquim,tel}-{frente,lado,andar-1,andar-2}.png` | Recortadas de `turma.png` (folha de sprites enviada pelo responsável) por `tools/preparar_arte.py` | Do responsável pelo projeto; uso neste jogo |
| `public/assets/arte/vale.jpg` | Mapa do vale com balão e barco enviado pelo responsável (substitui `vale.png` da 0.2) | Do responsável pelo projeto |
| `public/assets/arte/{patinho,vitoria-regia,bibi,cogumelo-*,sino-laco,xilofone,girassol}.png` | Recortadas de `itens.png` da versão 0.2 | Do responsável pelo projeto |
| Céu, colinas, gramado, castelo, flores, ponte, peças, lago, bolhas, botões, ícones, mão-guia | Desenho procedural em `src/game/art/pintura.ts` (Canvas 2D) | Código do projeto |
| `public/icons/icon-192.png`, `icon-512.png` | Gerados por script (PIL) | Código do projeto |
| `legado/jogo/*.png` | Versão 0.2, preservada sem alteração | Como na 0.2 |

`cenas.png`, `jardim.png` e `mapa.png` da 0.2 não são usadas como fundo porque trazem as crianças desenhadas na imagem. Com fundos limpos (sem personagens) eles podem voltar.

## Áudio

| Item | Origem | Licença |
|---|---|---|
| Falas `public/assets/voz/*.mp3` (42) | Síntese local com Piper 1.9.1 e a voz `pt_BR-edresson-low`; tom e ritmo por personagem com ffmpeg (rubberband) | Piper: MIT. Voz: treinada no TTS-Portuguese-Corpus, CC BY 4.0 — **exige atribuição** (feita nos créditos e aqui) |
| Instrumentos (sino, madeira, água, cogumelos, base) e efeitos | Sintetizados em tempo real em `src/audio/motor.ts` (Web Audio) | Código do projeto |
| Música da festa | Composta em tempo real a partir das escolhas da criança (`src/audio/composicao.ts`) | Código do projeto |

Atribuição exigida: *Voz sintética baseada no modelo "edresson" (TTS-Portuguese-Corpus, Edresson Casanova et al., CC BY 4.0), via Piper (Rhasspy, MIT).*

## Código de terceiros

| Pacote | Licença |
|---|---|
| Phaser 3.90 | MIT |
| Vite, vite-plugin-pwa, Workbox | MIT |
| TypeScript | Apache-2.0 |
| Vitest | MIT |
| Playwright (só testes) | Apache-2.0 |
