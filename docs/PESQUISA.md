# Pesquisa no GitHub — jogabilidade e voz

Objetivo: tornar a voz menos robótica e melhorar a jogabilidade para 2 a 6 anos, sem rastreamento e funcionando sem rede.

## Voz (problema principal da 0.2)

A 0.2 falava com `speechSynthesis` do navegador. A voz varia por aparelho, costuma ser robótica em pt-BR, às vezes depende de rede e não existe em alguns Android.

| Projeto | Licença | Avaliação | Decisão |
|---|---|---|---|
| [rhasspy/piper](https://github.com/rhasspy/piper) | MIT | TTS neural leve, roda offline, tem vozes pt-BR | **Usado** para gerar os MP3 antes do build; nada roda no aparelho |
| Voz `pt_BR-edresson-low` | CC BY 4.0 | Única voz pt-BR disponível pelo GitHub nesta sessão | **Usada**, com tom por personagem |
| Vozes `pt_BR-faber-medium` e outras | CC BY / variadas | Soam melhores, mas ficam no Hugging Face, bloqueado pela rede desta sessão | Próximo passo: regenerar com `tools/gerar_vozes.py` |
| Coqui XTTS / clonagem | CPML / não comercial | Clonaria vozes reais, o que o projeto proíbe | Descartado |
| Gravação humana | — | Melhor resultado para crianças | Roteiro pronto em `ROTEIRO.md`; basta trocar os arquivos |

## Jogabilidade e áudio

| Projeto | Licença | O que aproveitar | Decisão |
|---|---|---|---|
| [phaserjs/phaser](https://github.com/phaserjs/phaser) | MIT | Cenas, tweens, câmera, escala FIT, entrada unificada toque/mouse | **Usado** |
| [rexrainbow/phaser3-rex-plugins](https://github.com/rexrainbow/phaser3-rex-plugins) | MIT | Arrastar com limiar, gestos, legendas | Só a ideia do limiar de arrasto (feito no próprio Phaser) |
| [bbc/childrens-games-genie](https://github.com/bbc/childrens-games-genie) | Apache-2.0 | Práticas da BBC para jogos infantis: alvos grandes, pausa, legendas, área do adulto | **Seguido** como referência de acessibilidade |
| [Tonejs/Tone.js](https://github.com/Tonejs/Tone.js) | MIT | Agendamento musical | Não usado: o motor próprio é menor e basta para 16 passos |
| [goldfire/howler.js](https://github.com/goldfire/howler.js) | MIT | Reprodução de áudio | Não usado: Web Audio direto evita fala sobreposta e permite abaixar a música sob a voz |
| [vite-pwa/vite-plugin-pwa](https://github.com/vite-pwa/vite-plugin-pwa) | MIT | Funcionar sem rede | **Usado** |
