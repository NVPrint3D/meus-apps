# NVPrint3d Personalizados — app separado (PWA estático, sem login)

Geradores de personalizados da NVPrint3d com **visor mockup** de como a
peça vai ficar impressa. Pedido de Marco em 28/12/2026 20:14: separado
da Gestão (onde o Kit Escolar nasceu como aba) e com visor tipo mockup.
Uso particular, sem planos e sem limites.

- App: https://nvprint3d.github.io/meus-apps/personalizados/
- Manual: https://nvprint3d.github.io/meus-apps/personalizados/manual.html
- Fonte: `~/workspace/nvprint3d-personalizados/`; publicação pela pasta
  `personalizados/` do repo `NVPrint3D/meus-apps` (staging em
  `~/workspace/nvprint3d-personalizados-publicar/`), mesmo caminho da Gestão.
- Sem login e sem servidor: dados só neste aparelho, chave local
  `nvprint3d_personalizados_*`, cache `nvprint3d-personalizados-v3`,
  ícone/manifest próprios. Um app nunca lê nem sobrescreve o outro
  (Gestão e Comercial intactos; a Gestão só ganhou um link para cá).

## O que tem

1. **Kit Escolar Volta às Aulas** — lógica provada reaproveitada
   integralmente do gerador que estava na Gestão (`kit-escolar.js`):
   lista de nomes com acento/composto, turma, cor base/letras, PLA/PETG,
   6 itens ligáveis (tag mochila, chaveiro, ponteira de lápis/caneta
   traseira/protetora, régua 15 cm, marcador de livro, plaquinha de
   estojo), presets/formato/medida da ponteira (redondo, triangular 3,
   pentagonal 5, hexagonal 6), modelos alternativos de régua/ponteira,
   figura SVG de contorno simples,
   universal P/G com avisos honestos, acabamentos, ZIP de STLs
   aluno/item/cor watertight em Z=0 + lista de conferência, preço no
   padrão Marco com a conta mostrada. Sem dependência da Gestão:
   orçamento vira **copiar texto** e WhatsApp só no clique, sem número
   embutido.
2. **Visor mockup** (`mockup.js`) — desenha a peça a partir das mesmas
   máscaras que geram o STL (forma, cantos, olhal, ponteira, nome em
   relevo com sombra, cores escolhidas, cotas em mm), com contexto
   desenhado por item (mochila, argola com chaves, lápis/caneta no
   formato/medida, caderno, livro, estojo), atualização ao vivo,
   zoom/girar/inclinar (controles e arrastar), fundo claro/escuro,
   grade com todos os itens do aluno e **PNG 1200×800** para o cliente
   aprovar. Desenhos próprios em canvas, sem imagem de terceiro.
3. **Nome, fonte e tamanho na primeira tela** (v3, 28/12/2026 21:41):
   bloco "1. Digite o nome" no topo, antes do visor; 5 fontes livres
   embutidas (`fontes.css`, subset latino base64: Forte=Noto Sans
   Black, Moderna=Liberation Sans Bold, Larga=DejaVu Sans Bold,
   Clássica=Liberation Serif Bold, Estreita=Noto Sans Condensed Black;
   Noto/Liberation SIL OFL 1.1, DejaVu licença permissiva) com prévia
   do nome — mesma fonte no visor, na máscara e no STL; tamanho da
   letra automático (maior que cabe) ou manual em % limitado ao que
   cabe, com altura em mm no item do visor.
4. **Modelos prontos no MakerWorld** (v3): seção de atalhos p/ projetos
   editáveis de terceiros (só link em nova aba + copiar nome do aluno
   do visor + aviso de licença); nenhum arquivo deles no nosso ZIP.
5. **Fila aprovada, só estrutura “em breve”**: QR útil; Aniversário
   (topo de bolo); Casa e quarto; Empresa e evento — entram depois,
   um por vez.

Regra: toda alteração no programa atualiza o manual junto. Nada de
copiar código/marca/assets de terceiro.

v5 (28/12/2026): projeto 3MF 1 item por mesa em 2 cores (rota
principal AMS/BMCU), ZIP por cor como alternativa com aviso no
LEIA-ME, visor 3D da geometria exata que vai sair. Detalhe em
TESTES.md.

v6 (29/12/2026): referências MakerWorld que o Marco mandou (ponteiras
nome no topo/temática, chaveiro cursivo/anime, régua temática, kit 21
peças, editor de régua) medidas e incorporadas com implementação
própria — seletor de tipo de ponteira (tubo/nome no topo/temática/
protetora), temas próprios (9 silhuetas), chaveiro cursivo com coração
(fonte Cursiva=Pacifico OFL embutida) e anime em camadas 3 cores,
régua temática/janela de leitura 10/15/20 cm relevo/gravado, itens
novos ligáveis (marcadores de matérias, clipes temáticos, identificador
vazado, NFC opcional na tag), tela em seções numeradas/recolhíveis.
Detalhe em TESTES.md.

v7 (29/12/2026): kit completo padrão (21 peças), prévia grande da mesa
completa com geometria exata, paleta masculino/feminino, inicial,
ponteira em T plana, tag mochilinha, marcadores em cartão, clipes
verticais, saída principal 3MF mesa completa 2 cores, cache v7.

v8 (29/12/2026): rodada 1 Protocolo Cópia Fiel — matriz referência
3899969 × nosso; furo do identificador vazado corrigido p/ medida do
corpo +0,3 mm (era Ø5 fixo), ajuda curta nos campos nome/matérias/
medida, cache v8. Teste 15/15 caso Ana.

v13 (01/01/2027): referência Central 3D Maker Kit Volta às Aulas
(vídeos públicos assistidos; matriz em
~/workspace/nvprint3d/kit-escolar-personalizado-projetos/MATRIZ-CENTRAL3D-2027-01-01.md)
incorporada com implementação própria: estojo com divisórias
(caixa 178×74×28, 3 compartimentos, tampa nome/tema relevo 2 cores,
aro p/ colar, mesa própria no 3MF, sem suporte, encaixe sem teste
físico), lista de material editável (copiar/imprimir/baixar, LEIA-ME
e orçamento), temas unicórnio/sereia/leão/raposa, resumo "o que vem
no kit" com quantidades (23 peças padrão), mão de obra R$20/h,
tempo padrão 320 min/18 min mão de obra, cache SW v13. Gestão e
Comercial intactos.

v14 (01/01/2027): seção "Chaveiro com nome" DENTRO do app (aba própria,
link direto #chaveiro), cópia fiel autorizada por Marco da tela da
Central 3D Maker a partir do print dele — comportamento/fluxo/tela
funcional, implementação 100% própria (`chaveiro-nome.js`, ícones
desenhados em canvas, cores nossas). Texto → imagem depois do nome
(Sem + 23 ícones) → O que fazer (só Chaveiro) → letra (6 fontes
embutidas, Cursiva=Pacifico) + comprimento total mm automático na
altura + usar minha fonte (.ttf/.otf/.woff local) → prévia girável
sobre grade com cotas, expandir e PNG → tamanho/peso/tempo/trocas
estimados (modelo declarado) → Baixar 3MF (2 cores, extruders 1/2),
STL, um STL por parte (ZIP base/nome/ícone), calcular preço (conta
Marco visível) → material PLA/PETG/Silk, preenchimento %. Geometria:
base contorno do nome+ícone com offset + olhal Ø3 parede ≥1,8,
3 mm total (nome embutido 1 mm), arquivo virado nome na mesa Z=0,
watertight, sem suporte. Registro/matriz em
~/workspace/nvprint3d/clone-fiel/chaveiro-com-nome/. Cache SW v14.

v15 (02/01/2027): "Ajustes da peça" no Chaveiro com nome — expansão nossa a
pedido do Marco no gate real (Vitória 70mm maçã, olhal circulado): tamanho
do furo Ø2–8mm parede ≥1,8, posição do furo esquerda/direita + ajuste fino
H/V limitado com aviso, espaçamento das letras −2..+4mm, borda da letra
(0=automática v14, ou 0,2–4mm), espessura da base 2–5mm, altura da letra
0,4–2,4mm, imagem antes/depois + tamanho 50–150%, formato da base
contorno/retangular, cor base/nome com paleta rápida + cor livre. Padrões
= v14 (Sofia padrão intacta no teste). Matriz CF-034..041, cobertura
91,9%. Cache SW v15.

v16 (02/01/2027): Lote A da rodada "termine as outras partes" + 2 pedidos
do Marco no gate v15 (01:29). Nova aba "Chaveiro com imagem" (#chaveiro-imagem,
`chaveiro-imagem.js`): upload local PNG/JPG/SVG (nada sai do aparelho),
separação 2–6 cores por quantização k-means própria (conceito/código da
ferramenta "Logo por cores" das Ferramentas NVPrint3D reaproveitado, sementes
por histograma), fundo branco ignorado liga/desliga (só branco ligado à borda;
branco interior vira camada + aviso), prévia das cores separadas com paleta
editável, largura mm proporcional, espessura base/altura camadas, furo
Ø/lado/ajuste fino padrão v15 parede ≥1,8 limitar+avisar, prévia girável com
cotas + PNG, 3MF extruders por cor, STL, ZIP um STL por cor nomeado, arquivo
virado face lisa Z=0 watertight, preço fórmula Marco conta aberta, aviso de
licença, bordas com erro+download travado (sem imagem/inválida/grande demais
resolução declarada/cor única), aviso detalhe fino bico 0,4. Pedidos Marco:
arrastar o furo direto na prévia (nome E imagem, mouse+toque, sync lado/
sliders dois sentidos, cursor move, girar fora/zoom intactos) e "Buscar SVG
no computador" (nome: contorno simples relevo antes/depois tamanho v15;
imagem: SVG colorido separa cores; kit: rótulo achável) com sanitização e
recusa clara de complexo. Teste 53/53 + regressão v15 31/31, kit 23 peças.
Registro em ~/workspace/nvprint3d/clone-fiel/chaveiro-com-imagem/. Cache SW v16.
Sem prova física ainda.

v17 (02/01/2027): Lote B da rodada "termine as outras partes". Nova aba
"Caneca personalizada" (#caneca, `caneca.js`, implementação própria):
texto/nome (2 linhas, texto longo reduz+avisa) + foto/logo local
PNG/JPG/SVG sanitizado (nada sai do aparelho), 6 fontes embutidas, cor
do texto, posição/tamanho arte e texto arrastando na arte plana ou por
controles mm, fundo transparente/branco/cor livre; cor corpo/alça/
interior paleta+livre; mockup girável desenhado em canvas (arte fatia a
fatia na curvatura, sem imagem de terceiro) + PNG 1200px p/ cliente
aprovar; arte plana sublimação 200×85mm (caneca 325ml Ø82×95, margem
segurança 5mm com guia) a 300 DPI = 2362×1004px (px=mm/25,4×DPI, DPI
gravado no PNG via pHYs), espelhar opcional, arquivo nomeado
nome/medida/DPI; preço custo caneca em branco EDITÁVEL (vazio=avisa,
não inventa) + mão de obra min×R$20/h, perda /0,90, ×1,7/×2,0/×2,4,
cartão +5%, conta aberta, sem filamento/máquina; bordas travam/avisam
(sem arte+texto, inválida, estouro de área, texto longo); aviso de
licença. Modelo 3D imprimível NÃO incluído (parcial declarado: PLA não
serve p/ bebida quente/contato alimentar; prioridade sublimação+
mockup). Registro em ~/workspace/nvprint3d/clone-fiel/caneca/. Cache
SW v17. Sem prova física/sublimação real ainda.

v18 (02/01/2027): Lote C da rodada "termine as outras partes". Nova aba
"Letreiro LED com palavra" (#letreiro, `letreiro-led.js`, implementação
própria): palavra/nome, 6 fontes embutidas (incl. Cursiva), espaçamento
−2..+6mm, largura total mm com altura proporcional, profundidade da
caixa 12–60mm, parede 1,6–4/fundo 1,2–3 declarados, tampa/difusor
separada (aba 0,8–2,4mm + plugue 5mm com folga 0,1–0,5mm/lado, padrão
0,2), passagem de cabo inferior/esquerda/direita/traseira/sem Ø4–16mm,
furos p/ pendurar Ø4 no fundo opcionais, cor caixa/tampa paleta+livre,
prévia girável com cotas + PNG + simulação aceso/apagado rotulada,
3MF caixa filamento 1/tampa filamento 2 (1 mesa se couber, senão 2
mesas declaradas), STL, ZIP caixa/tampa+LEIA-ME watertight Z=0, medida
interna/folga declaradas tela+LEIA-ME, preço fórmula Marco conta aberta
+ campo opcional custo fita LED+fonte (vazio=sem, não inventa), aviso
LED/fonte/bateria NÃO inclusas + tampa translúcida/branca + testar
encaixe antes de vender lote + elétrica do cliente/instalador. Bordas:
vazia trava, longa avisa traço/altura, profundidade pequena avisa,
>256mm trava download. Registro em
~/workspace/nvprint3d/clone-fiel/letreiro-led/. Cache SW v18. Sem
prova física ainda.

v19 (02/01/2027): Lote D da rodada "termine as outras partes". Nova aba
"Placa QR" (#placa-qr, `placa-qr.js`, implementação própria): tipos
Instagram (@usuário → URL do perfil), link/texto livre, Wi-Fi (SSID,
senha escapada, WPA/WEP/aberta, oculta) e Pix BR Code EMV com
CRC16-CCITT (nome ≤25/cidade ≤15 maiúsculas sem acento, valor e txid
opcionais, "***" sem txid, chave classificada com aviso sem bloquear
aleatória). Codificador QR próprio no arquivo (modo byte UTF-8,
versões 1–40, EC L/M/Q/H padrão M, máscara por penalidade; constantes
das tabelas da especificação ISO/IEC 18004), sem API externa. Placa
50–240mm, borda 4–16, espessura 2–6, QR relevo 0,4–1,6, cor base/QR
paleta+livre com aviso invertido/contraste, texto editável, fixação
suporte de mesa (pé com rasgo folga 0,3/lado, encaixe 9mm) ou furo
Ø2–8 posição+ajuste fino parede ≥1,8 fora da zona de silêncio (4
módulos sempre), prévia girável com cotas + PNG prévia + PNG placa
plano, módulo mm calculado com aviso/recomendação de tamanho mínimo,
3MF base+suporte fil.1 / QR+texto fil.2 (1 mesa ou suporte separado
declarado), STL, ZIP base/QR-texto/suporte+LEIA-ME watertight Z=0,
preço fórmula Marco conta aberta, conteúdo exato visível+copiar,
limpar dados da aba. Prova automatizada: decodificador independente
(zxing-cpp, só no teste) lê de volta o conteúdo EXATO de cada tipo a
partir da matriz e do PNG da placa, CRC/campos BR Code conferidos por
cálculo independente, 160/160 versões×EC. Registro em
~/workspace/nvprint3d/clone-fiel/placa-qr/. Cache SW v19. Sem prova
física/leitura em celular real ainda. Publicação v18+v19 juntas
pendente do cartão do Marco (push não tentado nesta rodada).
