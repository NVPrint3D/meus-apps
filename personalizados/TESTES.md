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
