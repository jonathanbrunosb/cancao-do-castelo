# Gigi, Joaquim e Theo — A Canção do Castelo
 
[▶ Jogar online](https://cancao-do-castelo-gjt.burlymeadow4.chatgpt.site) · Acesso privado do proprietário.

Versão jogável 0.2 • português brasileiro

Abra jogo/index.html em navegador moderno ou sirva a pasta jogo com python -m http.server 8080 -d jogo. Para gerar um HTML único com todos os gráficos incorporados, rode python build.py na raiz. O jogo não exige instalação de pacotes nem conexão. A disponibilidade de voz e de retomada local depende do navegador. Para crianças pequenas, prefira a tela na horizontal com um adulto acompanhando.

## Passeios no vale

Toque na trilha para a turma andar até o ponto mais próximo ou escolha diretamente um destino. O barco e o balão estão disponíveis desde a primeira visita ao mapa. O progresso da aventura principal fica separado das brincadeiras extras. A estrela vira uma marca verde ao terminar.

- Barco dos Pares. Encontre os pares debaixo das folhas. O nível inicial de ajuda deixa as figuras abertas para crianças menores. A nota musical revela as figuras por alguns segundos nos demais níveis.
- Balão das Nuvens. Escolha ora o maior, ora o menor balão e observe a subida. O número de rodadas varia de duas a quatro.
- O módulo jogo/vale.js usa as ilustrações originais vale.png e turma.png, criadas para esta expansão. Execute node rotas.test.js para validar todos os trajetos.

## Como brincar

- A pausa no topo esquerdo dá acesso ao mapa, ao som e ao nível de ajuda. O nível inicial é 4 anos. Alterar a ajuda reinicia a fase em andamento e mantém as anteriores concluídas.
- O botão direito repete a pista. Toque na flor indicada. Depois siga a luz no mapa. Na ponte escolha ou arraste a peça até a forma clara.
- Encontre os patos sob as folhas. No bosque espere a demonstração e repita os toques. Depois improvise antes de ir ao mapa. As últimas quatro notas livres substituem o padrão aprendido.
- No salão toque nos quatro instrumentos e depois no sino. A festa usa os motivos salvos. Há uma opção para encerrar antes do último compasso.
- Para recomeçar uma fase, escolha o local já aberto no mapa. O navegador guarda uma fase em andamento por vez.

## Desenvolvimento

HTML, CSS, JavaScript, Web Audio e síntese de voz do navegador. Sem servidor de dados. As ilustrações mapa.png e jardim.png vieram das prévias deste projeto. cenas.png e itens.png foram geradas para esta versão. Os gráficos são usados como fundos e objetos separados por coordenadas CSS. Não há música comercial ou gravação de terceiros. A voz do sistema pode depender de rede. O jogo não solicita microfone, câmera ou dados de cadastro.

Para os testes use Python 3, Playwright para Python e indique o executável de Chromium na variável de ambiente CHROME. Execute python build.py, python teste.py e python extra.py. O primeiro teste simula toques em quatro resoluções. O segundo verifica situações isoladas e a conclusão automática da música offline.

## Limites da versão

Caminhada por trilhas no mapa com poses ilustradas em turma.png. Os cinco cenários principais ainda usam personagens fixos. Ainda sem vozes gravadas, instalação PWA, desafios extras de distribuição de lírios ou validação com crianças. Em telas verticais o palco permanece panorâmico. Os testes simulam navegadores e não substituem testes em dispositivos físicos.
