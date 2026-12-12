# Gigi, Joaquim e Theo — A Canção do Castelo

Aventura musical em português do Brasil para crianças de 2 a 6 anos. O sino do castelo perdeu a canção; a turma e a abelha Bibi atravessam o vale e montam uma música nova com as escolhas da criança.

Versão 0.3 · Vite + TypeScript estrito + Phaser 3 + Web Audio · PWA (abre sem rede depois do primeiro acesso).

A versão anterior (0.2, HTML único) está preservada em [`legado/`](legado/).

## Rodar

```bash
npm ci
npm run dev          # http://localhost:5173
npm run build        # tsc estrito + build em dist/
npm run preview      # serve dist/ em http://localhost:4173
npm test             # testes unitários (vitest)
npm run test:e2e     # testes de navegador (Playwright + Chromium)
npm run test:qa      # casos extras do validador Ultron (teclado, adulto, offline, vozes)
```

O teste de navegador usa o Playwright instalado na máquina (`NODE_PATH=$(npm root -g) npm run test:e2e` quando ele é global). Capturas e resultados vão para `artifacts/e2e/`.

## Fases

| Fase | O que a criança faz | Vira na festa |
|---|---|---|
| Jardim | Acorda as flores pela cor; Bibi pousa e o sino da torre acende | Sino (sequência de flores) |
| Ponte | Encaixa peças pela forma; no nível 3 completa um padrão | Madeira (ordem dos encaixes) |
| Lago | Encontra e conta os patinhos, sem contar duas vezes | Água (quantidade) |
| Bosque do Eco | Repete os cogumelos grave, médio e agudo; depois improvisa | Cogumelos (últimas notas) |
| Festa | Liga e desliga camadas, chama o sino grande | Música final salva |

Depois dos créditos o palco continua aberto para brincar.

## Ajuda

Três níveis na área do adulto (segure o botão de pausa por 1,5 s): **1** um toque resolve e há poucos objetos; **2** escolha entre três; **3** padrões, sequências e velocidade. Em qualquer nível: 6 s sem ação, a Bibi olha para o alvo; 12 s, uma mão mostra o gesto sem resolver; 2 erros seguidos deixam o alvo mais fácil.

## Voz

Cada fala é um MP3 local em `public/assets/voz/`, gerado com [Piper](https://github.com/rhasspy/piper) (MIT) e a voz aberta `pt_BR-edresson-low` (CC BY 4.0), com tom e ritmo próprios por personagem. A voz do aparelho só entra se faltar um arquivo; sem nenhuma voz, a legenda segue sozinha. Para gravar vozes humanas, siga [`docs/ROTEIRO.md`](docs/ROTEIRO.md). Para regenerar:

```bash
pip install piper-tts==1.9.1   # modelo: release v0.0.2 do repositório rhasspy/piper
python3 tools/gerar_vozes.py --modelo caminho/pt_BR-edresson-low.onnx
```

## Privacidade

Sem login, anúncios, rastreamento, compras, chat, microfone, câmera ou links externos na área infantil. Nenhuma requisição sai da própria origem. O progresso fica só no navegador (`localStorage`, chave `cancaoCastelo.v1`).

## Documentos

- [`docs/INVENTARIO.md`](docs/INVENTARIO.md): origem e licença de arte e áudio
- [`docs/ROTEIRO.md`](docs/ROTEIRO.md): falas para gravação
- [`docs/RELATORIO.md`](docs/RELATORIO.md): comandos, resultados, limitações e itens provisórios
- [`docs/PESQUISA.md`](docs/PESQUISA.md): repositórios avaliados no GitHub
- [`.claude/agents/ultron.md`](.claude/agents/ultron.md): agente validador
