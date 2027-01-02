# Testes — NVPrint3d Personalizados

Teste local com dado descartável (nunca conta/dado real do Marco ou da
Flávia; o app nem tem login), tela real headless celular + PC,
evidências fora do repo em
`~/workspace/nvprint3d/app-personalizados-evidencias-2026-12-28/`.

Cobertura 28/12/2026 (app separado + visor mockup): lote de nomes com
acento e nome longo, ZIP de STLs revalidado por verificador
independente (trimesh: watertight, Z=0, dimensões), conta de preço
conferida à mão, mockup atualizando nome/cor/item/formato/universal,
grade de itens, PNG do mockup baixando, copiar texto do orçamento,
WhatsApp sem número embutido, estado de exemplo sem nomes, reload
mantendo escolhas na chave `nvprint3d_personalizados_*`, capturas
celular/PC, sem erro de página. Resultado detalhado no relatório da
entrega e em `teste-personalizados.json` nas evidências.

Rodada v2 (28/12/2026 noite, pedido do Marco na tela real): tag de
lápis/caneta removida; entrou a ponteira (traseira/protetora, presets/
formatos/universal P/G, face plana p/ letras); modelos alternativos de
régua (clássica, ondulada, estrela, coração, olhal) e de ponteira
(clássica, topo estrela/coração/foguete) com seletor nas opções e no
visor; upload de figura SVG local sanitizado aplicado em relevo
(régua, topo da ponteira e ao lado do nome nos outros itens).
Cobertura da rodada em teste-ponteira-modelos-svg.py nas evidências.

Pendente físico (antes de vender lote): ponteira em PETG em cada
formato/medida usado (traseira e protetora), retenção da universal
P/G, topo/figura colados e um kit completo impresso e colado
conferindo letras, peso e tempo para calibrar o preço.

Rodada v3 (28/12/2026 21:41, Marco na tela real: "Não achei onde
digitar nome, fonte, tamanho fonte..."): bloco "1. Digite o nome" no
topo, antes do visor (nome/turma, fonte, tamanho na primeira tela do
celular sem rolar); 5 fontes livres embutidas com prévia do nome
(Forte/Moderna/Larga/Clássica/Estreita), mesma fonte no visor, na
máscara e no STL; tamanho da letra automático ou manual em % limitado
ao que cabe, com mm no item do visor; seção "Modelos prontos no
MakerWorld" (5 links conferidos, nova aba, copiar nome do aluno do
visor, aviso de licença, nada de terceiro no ZIP). Cobertura em
teste_v3_nome_fonte_makerworld.py nas evidências (18/18: primeira tela
390×844, digitar atualiza visor, fonte muda máscara, slider 60%/teto
120%, persistência, links exatos, copiar nome, ZIP 24 STLs watertight
Z=0, sem erro celular/PC).

Rodada v4 (28/12/2026 noite, comparação com 5 exemplos MakerWorld
baixados p/ estudo — medidas/parâmetros, sem copiar arquivo/código/
desenho): tag de mochila ganhou fenda de alça 20×4 mm como opção de
fixação; placa do nome da ponteira maior (traço do exemplo "Ana S."
de ≈1,21 p/ 1,91 mm) e letras de 1,4 mm; escala da régua virou sulco
de 0,6 mm na base (traço solto na cor das letras não dava p/ colar).
Cobertura em teste_v4_comparacao_makerworld.py nas evidências
(7/7: fenda vazia, traço, escala fora das letras, ZIP 24 STLs
watertight Z=0, sem erro).

Rodada v5 (28/12/2026 noite, arquivo real do Marco kit-escolar-8-a.zip:
nome existia mas ficava enterrado na base ao abrir base+letras juntos):
botão "Projeto 3MF — 1 item por mesa (2 cores)" gera .3mf Orca/Bambu
com 1 mesa nomeada por aluno+item, objeto montado base filamento 1 /
letras filamento 2 (letras planas embutidas 0,2 mm, nome acima da
base; ponteira tubo em pé + letras/topo ao lado sem sobrepor), perfil
de referência 0,20/3 paredes/5% giroide, PEI texturizada PLA 65 °C;
ZIP por cor mantido com LEIA-ME avisando mesa separada. Visor refeito:
WebGL da geometria exata (mesmas malhas do 3MF/STL), atualiza ao
digitar, arrastar gira/inclina, pinça/roda zoom, grade com geometria
real, PNG da vista; fundo/sombra são cenário, fallback sem WebGL
avisado na tela. Cobertura em teste_v5_projeto_3mf.py nas evidências
(11/11: dados exatos Ana Flávia 8º A, 6 mesas nomeadas, limites por
mesa, watertight, nome sobre a base, ponteira sem sobrepor, perfil,
LEIA-ME, visor atualiza ao digitar, sem erro de página) + capturas
v5-visor3d-*.png conferidas. OrcaSlicer 2.5.5 CLI no PC do Marco
(--arrange 0, sem --no-check): 6/6 mesas fatiam, ponteira 2 filamentos
(1421/327 mm); itens planos no CLI saem 1 filamento mesmo com
metadado base/letras preservado na reexportação do próprio Orca e
estrutura igual à dos multipartes MakerWorld — limitação do CLI a
confirmar na GUI antes de imprimir (cores por mesa). Projetos reais
MakerWorld (trenó/cacto) também falham no CLI (-24), GUI é a prova.

Rodada v6 (29/12/2026, 8 referências medidas em sandbox + ficha):
teste_v6_referencias.py nas evidências, 37/37 — caso exato Ana Flávia
8º A com 9 itens, geometria watertight de tipos/modelos novos
(ponteira tubo watertight provado no trimesh desde a v5; contador JS
de arestas tem tolerância menor), anime 3 partes/extruders 1-3-2,
régua gravada 1 parte, 3MF 9 mesas/3 filamentos, capturas v6-*.png
conferidas (primeira tela, ponteira nome no topo/temática, chaveiro
cursivo, régua temática). Pendente: tela real do Marco, confirmação
de cores por mesa na GUI do Orca e teste físico (ponteira nome no
topo/temática em pé, encaixe, NFC com pausa).

## v7 (29/12/2026) — kit completo / mesa completa
Marco rejeitou a v6 ("quero daquele jeito igual ao kit 21 peças").
Referência renderizada (top_1/plate_1 do 3899969) como critério visual.
Padrão = kit completo 21 peças, prévia grande da mesa completa com
geometria exata, parâmetros agrupados sem seletor duplicado, saída
principal 3MF mesa completa 2 cores, migração do estado v6.
Teste: evidências 2026-12-29/teste_v7_mesa_completa.py — 20/20
(watertight, mesa na placa, 3MF 1 mesa/20 objetos, ZIP 20 STLs, preço).

## v8 (29/12/2026) — cópia fiel rodada 1
Matriz em evidências 2026-12-29/MATRIZ-COPIA-FIEL.md + lado a lado PNG.
Correção: furo identificador = medida+0,3, nome deslocado, ajuda curta.
Teste: teste_v8_copia_fiel.py — 15/15 (watertight todos, furo livre).
Pendente: tela real do Marco, teste físico ponteira/protetor/identificador.

## v10 (29/12/2026) — rodada corretiva tela real do Marco
Marco 02:15: "parecido mas muito longe do solicitado" (letra 0 mm, mesa
inclinada/pequena, sobreposição/corte, clipes "00", dinossauro miúdo,
nome cortado na régua, fonte/tamanho cortados). Correções: altura real
do glifo exibida (régua da mesa), prévia de frente grande (canvas
1330, inclinar 90) com a mesma função da saída 3MF, layout novo sem
sobreposição (bbox real da máscara, conflito detectado/avisado),
clipes carro/bola/dinossauro/foguete em silhueta grande, dinossauro
redesenhado maior, stencil compacto + nome inteiro na régua, 1ª tela
celular compacta, seções 1–6 recolhíveis, ajuda curta, paleta salva
sem sobrescrever tema, caps de largura p/ nome longo.
Teste: evidências 2026-12-29/teste_v10_corretiva.py — 17/17 (Ana
Flávia Souza 8a A, nome longo/curto, feminino rosa, 1ª tela 390×844,
3MF reaberto 21 objetos/extruders 1-2/placa, screenshots v10-* e
lado a lado). NÃO publicado: gate visual antes. Pendente: tela real
do Marco, prova física, régua 20 cm × clipes (aviso), NFC sem
cobertura, inicial global p/ turma, preço tempo fixo.

## v11 (29/12/2026) — rodada 2, revisão visual reprovou v10
Correções: escala 0–15 cm traços+números em RELEVO na cor das letras
nas duas réguas (geometria na máscara/3MF, cmMax = nominal, nunca 16);
formas stencil e U das matérias vazados de verdade (U cortado na base
com lingueta, placa da prévia escura p/ vazado ler como vazado);
ponteira T com placa sólida+haste larga (1 componente, furo vazado) e
protetor tubo DEITADO peça única com nome em relevo fundido na face +
faixa na boca (sem losango/plaquinha soltos; visor individual usa as
mesmas partes); tag mochila com 2 alças vazadas, argola no topo,
inicial grande e bolso com nome+turma; matérias maiúsculas, longas em
2 linhas, ARTE no padrão (migração do salvo); respiro nome×formas
(nome termina x=98, forma começa 104,5); nome abreviado declarado na
tela/manual; prévia de fonte forma curta inteira (Ana S.), subtítulo
da mesa em 2 linhas legíveis, abas quebram sem corte no celular.
Teste: evidências 2026-12-29/teste_v11_corretiva.py — 20/20 (Ana,
nome longo/Li/I, feminino, 1ª tela 390×844, 3MF reaberto 20 objetos/
extruders 1-2, screenshots v11-* + lado a lado novo). NÃO publicado.
Pendente honesto: tela real do Marco, prova física (tubo deitado:
ponte do teto da cavidade + retenção; ponteira T; U flexível), régua
20 cm × clipes (aviso), NFC sem cobertura, inicial global p/ turma,
preço tempo fixo, nome muito longo na régua de formas fica miúdo
(avisado), abertura no Orca não provada nesta rodada.

## v12 (29/12/2026) — rodada 3, revisão visual reprovou v11 (lista mínima)
Correções só da lista: (1) ponteira em T isolada DE FRENTE com nome e
furo — o visor mapeava a peça plana em (x,z) e mostrava só a silhueta
lateral fina; agora (x,y) igual à mesa. (2) U das matérias com fenda
de 5 mm cortada na base: o fundo da mesa aparece no vazado (antes
2,6 mm lia como linha escura sobre o azul); lingueta ~13 mm sólida.
(3) Tag: bolso maior (45,5–66,5), nome 51,8–58,8 e turma 60–64,7 com
respiro da aba, entre si e do fundo; inicial menor sem encostar no
bolso. (4) Chaveiro inicial virou placa sólida com olhal: inicial
10,8–27,5 e nome cursivo 30–40,5 em faixas separadas, sem sobrepor
nem truncar (Ana/longo/Li/I); identificador com respiro à direita
(letras até x=76 de 84, base até 78,5, também nome longo); protetor
sem a faixa branca da boca e nome terminando em x=29,6 de 38.
Sem regressão: escala, matérias/ARTE, subtítulo, protetor (tubo),
fonte, mesa frontal — mesmos testes da v11 dentro da suíte v12.
Cache SW v10. Teste: evidências 2026-12-29/teste_v12_corretiva.py —
30/30 (Ana 8a A, longo/Li/I, feminino, 1ª tela 390×844, isoladas
ponteira/tag/chaveiro/identificador/protetor, 3MF reaberto 20
objetos/extruders 1-2, screenshots v12-* + lado a lado). NÃO
publicado. Pendente honesto: revisão visual da v12, tela real do
Marco, prova física (U flexível com fenda larga, ponteira T, tubo
deitado), régua 20 cm × clipes (aviso), NFC, preço tempo fixo.

## v13 (01/01/2027) — Central 3D Maker incorporada
Vídeos públicos assistidos (kit Dhqr2CCADib; plataforma Dhkx-TQOKPq e
DhVJ__DOfp1 — só o 1º mostra o kit, nenhum mostra a tela do gerador).
Matriz em kit-escolar-personalizado-projetos/MATRIZ-CENTRAL3D-2027-01-01.md.
Novo: estojo com divisórias (mesa própria, watertight base/letras,
bbox 183×239×28, alturas 28/24/8/2,6/2), lista de material editável,
temas unicórnio/sereia/leão/raposa, resumo "o que vem no kit" 23
peças, mão de obra R$20/h. Teste caso Ana Flávia 8º A tema unicórnio:
15/15 (evidências em app-personalizados-evidencias-2027-01-01/,
capturas celular 1ª tela/mesa/estojo/lista lidas visualmente, 3MF
reaberto 2 mesas extruder 2, ZIP com lista e STLs do estojo).
Limite: encaixe tampa/aro/caixa sem teste físico.

## v14 (01/01/2027) — Chaveiro com nome (clone-fiel)
Seção nova em aba própria (#chaveiro), kit v13 sem regressão.
Teste reproduzível: ~/workspace/nvprint3d/clone-fiel/chaveiro-com-nome/teste_v14.py
(Playwright do venv-corte3d + trimesh; casos Sofia/Marco/nome longo/
vazio/trocas de letra-comprimento-material-preenchimento/downloads
3MF-STL-ZIP 2×/fechar-reabrir/console/regressão kit; geometria relida:
watertight, Z=0, dimensões, furo, 3MF 2 partes extruders 1/2).
Resultado e evidências na pasta do clone. NÃO publicado nesta rodada
(publicação é lote do coordenador); gate = clique do Marco.

## v15 (02/01/2027) — Ajustes da peça (Chaveiro com nome)
Teste reproduzível: ~/workspace/nvprint3d/clone-fiel/chaveiro-com-nome/teste_v15.py
31/31: caso exato Marco Vitória 70mm Cursiva maçã (~69×17×3), Sofia padrão
v14 intacta, furo Ø5 medido ~4,9mm e parede real 1,84mm na geometria relida (margem de grade +0,3 após revisão cruzada pegou 1,56mm) e Ø8, furo direita/
ajuste fino/extremos limitados com aviso, espaçamento −1/+2/+4, borda
0,8/3,6, paleta de cores, espessura 4 + letra 1,6 (trocas 8), imagem
antes/150%, base retangular, downloads 3MF/STL/ZIP 2× watertight/Z=0/
extruders 1/2, nome vazio travando, regressão kit, celular 390px, console
limpo. Screenshots v15-* nas evidências do clone. Sem prova física ainda.

## v16 (02/01/2027) — Chaveiro com imagem + arrastar furo + Buscar SVG
Teste reproduzível: ~/workspace/nvprint3d/clone-fiel/chaveiro-com-imagem/teste_v16.py
53/53: imagens próprias geradas por script (logo 3 cores fundo branco,
6 cores, branco interior, cor única, inválida; SVG contorno/colorido/
complexo/inválido), separação 2/3/6 cores com hex conferido, fundo
ligado/desligado, branco interior preservado+aviso, paleta trocada,
largura 50/80mm (49,6/79,0 reais), furo Ø5 parede 3,0 e direita, arrastar
furo mouse na imagem (cx 5,5→7,2 limitado+slider sincronizado 1,5) e no
nome (5,85→18,35 slider 12,5), arrastar fora gira, toque 390px move furo,
Buscar SVG nome (estrela antes 130%, ZIP relido, complexo/inválido
recusados sem quebrar, remover), SVG colorido 3 cores exatas, preço
conferido à mão (custo R$ 3,56 = conta), downloads 3MF/STL/ZIP 2×
(198.537/1.248.384/169.626 bytes), geometria relida trimesh (base+3 cores
watertight Z=0, furo Ø5,0 medido, centro exportado 54,50 = geometria,
parede real 2,80mm, 3MF extruders 1/2/3/4 XML válido), regressão Sofia/
Vitória/kit 23 peças, celular 390px upload 1ª tela, console limpo.
Regressão suíte v15 inteira rerodada: 31/31. Screenshots v16-* nas
evidências do lote. Sem prova física ainda; abertura no Orca não provada
nesta rodada (estrutura 3MF igual à provada no kit/nome).

## v17 (02/01/2027) — Caneca personalizada (Lote B)
Teste reproduzível: ~/workspace/nvprint3d/clone-fiel/caneca/teste_v17.py
(casos nome+logo, só texto, só foto, cores corpo/alça/interior, girar
mockup arrastando, arte PNG px/mm/DPI relidos do arquivo com PIL,
espelhar ligado/desligado com diferença de pixels provada, preço com
custo em branco de exemplo conferido à mão, bordas sem arte/inválida/
estouro/texto longo, regressão kit 23 peças + Sofia/Vitória + chaveiro
imagem, celular 390px, console limpo). Screenshots v17-* nas evidências
do lote. Sem prova física/sublimação real; medida conferir na caneca
real antes de vender. Resultado no registro do lote.

## v18 (02/01/2027) — Letreiro LED com palavra (Lote C)
Teste reproduzível: ~/workspace/nvprint3d/clone-fiel/letreiro-led/teste_v18.py
49/49 (Sofia 150mm prof20 e Aberto 220mm Forte prof35 downloads
3MF/STL/ZIP 2 rodadas, fontes, espaçamento, parede/fundo/tampa/folga,
cabo 5 posições+Ø, pendurar, cores, aceso/apagado, girar, PNG, 2 mesas
Sofia 240, preço sem/com LED conferido à mão, bordas vazia/longa/
profundidade/>256, regressão kit 23 + Sofia/Vitória + imagem + caneca,
celular 390px, console limpo; geometria relida trimesh watertight Z=0
dimensões/volume, 3MF mesas/extruder/XML) + adversarial_v18.py 9/9
(cavidade vazia/parede sólida por contains, furo pendurar, cabo
inferior aberto × sem fechado, traseira fura fundo, plugue/aba, folga
medida ~0,25mm/lado por amostragem — alvo 0,2 na grade de 0,2).
Screenshots v18-* nas evidências do lote. Sem prova física; encaixe,
brilho e fita só se provam imprimindo/montando.

## v19 (02/01/2027) — Placa QR (Lote D)
Teste reproduzível: ~/workspace/nvprint3d/clone-fiel/placa-qr/teste_v19.py
(venv-teste com zxing-cpp — decodificador independente só no teste,
nunca no app) 57/57: cada tipo gera e decodifica de volta p/ o
conteúdo EXATO a partir da matriz e do PNG da placa (Instagram, link,
Wi-Fi senha com caracteres especiais escapada + oculta, Wi-Fi aberta,
Pix sem valor, Pix com valor+txid+chave aleatória), BR Code campos
EMV e CRC16 conferidos por cálculo independente no teste, nome
cortado 25/cidade sem acento, placas 80/120mm módulo calculado
(1,561/2,537mm), furo Ø5 parede 5,5 × suporte 86×40×14 rasgo vazio/
parede sólida por contains, cores invertidas e contraste baixo
avisando, EC L×H muda módulos, downloads 2 rodadas (Instagram 120
suporte e Pix 100 furo: 3MF 1 mesa extruder 2 XML válido, STL, ZIP
por parte + LEIA-ME), geometria relida trimesh watertight/Z=0
(base 120×138×3, QR relevo z3–3,8 dentro da zona de silêncio,
suporte, base Pix 100×132 furo vazado), preço conferido à mão
(Pix 100: 42,1g/117,6min custo R$10,91 feira R$21,81), bordas
(vazios/inválidos por tipo, chave estranha e CPF errado avisam sem
travar, txid/valor inválidos travam, texto 3000 bytes estoura
capacidade, placa 60 Pix módulo 0,83 avisa+recomenda 96mm, 240+texto+
furo >256 trava), girar arrastando, regressão kit 23 + Sofia/Vitória
+ imagem + caneca + letreiro v18 Sofia, celular 390px, console limpo
+ adversarial_v19.py 14/14 (160/160 versões×EC do app decodificando
exatas no zxing, limite capacidade M 2331/L 2953 exato, UTF-8
acento/emoji, valor 1.234,56, CRC detecta adulteração, txid 25/26,
chave >77, furo Ø8 extremo parede 1,80, rasgo medido ~3,4mm na grade
0,2). Screenshots v19-* nas evidências do lote. Sem prova física/
leitura em celular real; publicação v18+v19 pendente do cartão do
Marco (push não tentado nesta rodada).
