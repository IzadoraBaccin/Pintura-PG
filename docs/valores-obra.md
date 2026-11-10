O cadastro solicita valor total da obra, material, mão de obra e custos adicionais.
Total de custos = material + mão de obra + soma dos custos adicionais.
Margem bruta (R$) = valor total da obra - total de custos.

A margem bruta aparece automaticamente no resumo final e nos detalhes da obra.
Pode ser negativa. Os cálculos usam centavos inteiros.
O lucro líquido legado permanece na API e no banco para compatibilidade,
mas não é solicitado nem participa do cálculo da margem bruta.

As migrações incrementais 202610290001_valor_obra e 202610290002_lucro_liquido
adicionam colunas opcionais: nas obras antigas, NULL significa não informado.
Essas duas alterações foram aplicadas diretamente ao banco local existente,
sem executar novamente a migração inicial. O banco local foi criado manualmente
e ainda precisa de conferência completa antes de registrar o histórico Prisma.

Os valores de parcelas são planejamento, com ajuste de centavos na última.
Ainda não há baixa de recebimentos nem regra confirmada para a base da comissão.
