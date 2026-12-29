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
