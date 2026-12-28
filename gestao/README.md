# NVPrint3d Gestão — app separado (PWA estático)

Gestão da operação NVPrint3d: orçamentos, estoque de filamento em
gramas, contas a pagar/financeiro, catálogo, vendas/estoque, fiado,
cálculos 3D e importação de NF-e de insumo. Uso particular do Marco,
sem planos e sem limites.

Personalizados NÃO mora mais aqui: em 28/12/2026 virou o app separado
NVPrint3d Personalizados (https://nvprint3d.github.io/meus-apps/personalizados/),
com visor mockup. A aba Personalizados da Gestão é só um link para lá;
o gerador do Kit Escolar foi removido daqui (lógica preservada no app novo).

Separado do NVPrint3d Comercial: link, chaves locais
(`nvprint3d_gestao_*`), arquivo no Drive (`nvprint3d-gestao-…`),
pasta de backup ("NVPrint3D Gestão Backup") e cache
(`nvprint3d-gestao-v4`) próprios. Um app nunca lê nem sobrescreve
os dados do outro. Imagem automática por nome desligada (só código
de barras exato com confirmação).

- App: https://nvprint3d.github.io/meus-apps/gestao/
- Manual: https://nvprint3d.github.io/meus-apps/gestao/manual.html
- Base reaproveitada do Comercial (login Google + Drive appdata),
  implementação própria, sem código/marca de concorrente.
- Regra: toda alteração no programa atualiza o manual junto.
