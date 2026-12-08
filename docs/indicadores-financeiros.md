# API de indicadores financeiros

As consultas exigem a sessão existente. A API retorna HTTP 401 sem sessão válida e HTTP 403 para perfis sem acesso ao recurso.

| GET | Perfil | Resposta |
|---|---|---|
| `/api/financial/summary` | ADMINISTRADOR | Objeto de totais da operação global atual. |
| `/api/financial/sellers` | ADMINISTRADOR | `{ sellers: [{ id, name, totals }], unassigned: totals }`. Inclui vendedores ativos sem obras. |
| `/api/financial/me` | VENDEDOR | `{ id, name, totals }` do vendedor identificado pela sessão. |

## Campos de totais

| Campos | Significado |
|---|---|
| `projectCount`, `missingGrossCount`, `unassignedCount`, `lossCount` | Quantidades inteiras de obras consideradas, sem bruto, sem vendedor e com prejuízo apurado. |
| `gross`, `contourFee`, `profit` | Somatórios apuráveis de bruto contratado, taxas Contour e lucros. Retornam `null` quando nenhuma obra do grupo tem bruto informado. |
| `material`, `labor`, `additionalCosts`, `operatingCosts` | Somatórios de custos conhecidos. Custos operacionais somam os três primeiros. |
| `expenses` | Custos operacionais de todas as obras do grupo mais a Contour das obras com bruto. |

Cada valor monetário apurável é uma string decimal em reais com duas casas, como `"100.12"`, `"-8.40"` ou `"0.00"`. Todos os cálculos e somas são feitos em centavos inteiros. A Contour é arredondada por obra antes da soma. O lucro soma apenas os resultados das obras com bruto definido e inclui prejuízos.

Os grupos usam o ID em `Obra.vendedorId`. Obras com esse vínculo nulo vão para `unassigned`. Obras vinculadas a vendedores desativados são contabilizadas no consolidado se continuarem ativas. O resultado individual administrativo lista vendedores ativos.

Obras excluídas logicamente ficam fora das consultas. Os resultados refletem o estado atual do banco e incluem todas as obras elegíveis, sem filtro por período. O bruto contratado é um indicador comercial. Recebimentos e fluxo de caixa ainda não são apurados por esta API.
