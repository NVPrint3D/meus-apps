# Testes — NVPrint3d Gestão

Teste local com dado descartável (nunca conta/dado real do Marco ou
da Flávia), tela real headless celular + PC, evidências fora do repo
em ~/workspace/nvprint3d/app-gestao-evidencias-2026-12-28/.

Cobertura 28/12/2026: orçamento (total conferido, desconto %,
converter em venda com baixa e não-duplicação), filamento em gramas
(cadastro, baixa, alerta de mínimo, valor em estoque), contas a
pagar (vencida, paga no mês, resumo financeiro e saldo previsto),
reload mantendo dados, estado vazio, isolamento de chaves/arquivo
Drive em relação ao Comercial. Resultado detalhado no relatório da
entrega; nenhum defeito S1/S2 aberto para publicar.

Kit Escolar (28/12/2026): lote de 3 nomes (acento + nome longo) e
lote simulado de 30, STLs conferidos por verificador independente
(watertight, Z=0, dimensões), ZIP por cor + lista de conferência,
conta de preço conferida à mão, orçamento criado local com total
certo, estado vazio, reload e capturas celular/PC. Evidências em
~/workspace/nvprint3d/app-gestao-evidencias-2026-12-28/kit-escolar/.
Pendente físico: ponteira de lápis/caneta em PETG e um kit completo
impresso antes de vender lote (ponteira no app Personalizados v2
desde 28/12/2026,
com modelos alternativos de régua/ponteira e figura SVG de contorno
simples; card e manual da Gestão atualizados na v5).

Personalizados separado (28/12/2026): gerador do Kit Escolar removido
da Gestão e publicado como app próprio com visor mockup
(https://nvprint3d.github.io/meus-apps/personalizados/, testes em
~/workspace/nvprint3d/app-personalizados-evidencias-2026-12-28/).
Na Gestão, aba Personalizados virou link; orçamento, filamento e
financeiro conferidos sem regressão após a remoção; cache v5 só apaga
cache da própria Gestão (não o dos Personalizados, mesma origem).
