# NVPrint3d Gestão — app separado (PWA estático)

Gestão da operação NVPrint3d: orçamentos, estoque de filamento em
gramas, contas a pagar/financeiro, catálogo, vendas/estoque, fiado,
cálculos 3D, importação de NF-e de insumo e Personalizados
(Kit Escolar Volta às Aulas: gerador de STLs por cor em lote). Uso particular do Marco,
sem planos e sem limites.

Separado do NVPrint3d Comercial: link, chaves locais
(`nvprint3d_gestao_*`), arquivo no Drive (`nvprint3d-gestao-…`),
pasta de backup ("NVPrint3D Gestão Backup") e cache
(`nvprint3d-gestao-v2`) próprios. Um app nunca lê nem sobrescreve
os dados do outro. Imagem automática por nome desligada (só código
de barras exato com confirmação).

- App: https://nvprint3d.github.io/meus-apps/gestao/
- Manual: https://nvprint3d.github.io/meus-apps/gestao/manual.html
- Base reaproveitada do Comercial (login Google + Drive appdata),
  implementação própria, sem código/marca de concorrente.
- Regra: toda alteração no programa atualiza o manual junto.
