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
