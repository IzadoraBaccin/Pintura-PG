# Estado da integração

A autenticação e o cadastro de obras já usam a API. Consulte [conexão e execução](conexao.md). As referências abaixo a login demonstrativo e localStorage descrevem o estado anterior. A execução contra MySQL depende de DATABASE_URL local.

# Banco inicial — usuários e obras

Escopo atual: somente duas tabelas MySQL, Usuario e Obra. Substitui a proposta anterior com clientes, vendedores, vendas, parcelas e comissões separados. O SQL inicial é para um banco vazio; nenhum banco real foi alterado.

## Usuario: acesso ao aplicativo

- id: identificador único.
- name, email, passwordHash: nome, e-mail único e hash da senha.
- Senha aceita letras e números e é recebida como texto pela API. Não converter para número, não salvar em texto puro e não devolver o hash ao navegador.
- perfil: ADMINISTRADOR ou VENDEDOR. Padrão VENDEDOR; somente um administrador autorizado pode conceder outro perfil.
- photoUrl: foto opcional.
- createdDate, updatedDate e deleteUserDate: criação, atualização e desativação.

A interface atual de login continua demonstrativa. Cadastro real, verificação da senha e sessão precisam ser implementados no servidor.

## Obra: cliente dentro do cadastro

| Campo | Conteúdo |
|---|---|
| usuarioId | ID do usuário que cadastrou a obra; FK para Usuario |
| nomeCliente / telefoneCliente | Dados do cliente desta obra |
| nomeObra | Nome com letras, números, espaços e símbolos |
| cep / cidade / rua / numeroImovel / bairro | Endereço da obra |
| dataInicio / previsaoTermino | Datas de calendário; a tela informa previsão, não conclusão efetiva |
| custoMaterial / custoMaoObra | Custos em DECIMAL(14,2), não negativos |
| outrosCustos | Lista JSON com descrição e valor juntos em cada item |
| quantidadeParcelas / dataVencimento | Quantidade inteira >= 1 e vencimento planejado |
| formaPagamento | PIX, TRANSFERENCIA, BOLETO, CARTAO ou DINHEIRO |
| vendedorId | Usuário responsável, opcional, FK para Usuario |
| pintorResponsavel / observacoes | Texto opcional |
| tipoComissao | CAPTADA ou REPASSADA |
| createdDate / updatedDate / deleteObraDate | Datas de controle |

Nome do cliente, telefone e nome da obra são obrigatórios, conforme o formulário atual. Endereço e datas podem ser NULL. Telefone e CEP são texto sem máscara (DDD com 10/11 dígitos e CEP com 8). Número de imóvel é texto para aceitar “12A”, “s/n” e apartamento. Strings opcionais vazias devem virar NULL.

Não existe tabela separada de cliente: o mesmo cliente em duas obras terá os dados em cada obra. Alterar uma obra não atualiza automaticamente os dados do cliente nas outras.

usuarioId identifica quem cadastrou; vendedorId identifica o responsável selecionado. A API deve obter usuarioId da sessão e conferir que o vendedor selecionado possui perfil VENDEDOR e está ativo. Um usuário pode criar ou acompanhar várias obras.

```mermaid
erDiagram
  Usuario ||--o{ Obra : cadastra
  Usuario o|--o{ Obra : responsavel
```

## Outros custos

Formato de Obra.outrosCustos:

```json
[
  { "id": "gasto-1", "descricao": "Frete", "valor": "150.00" },
  { "id": "gasto-2", "descricao": "Aluguel de andaime", "valor": "400.00" }
]
```

Cada objeto mantém descrição e valor juntos. Padrão: lista vazia. O banco valida que é uma lista JSON; a API deve validar cada item: ID único dentro da lista, descrição preenchida (até 255 caracteres) e valor decimal positivo, com até duas casas decimais e dentro de DECIMAL(14,2). O JSON não oferece uma coluna DECIMAL por item: usar string decimal e calcular com aritmética decimal no backend. Atualizações concorrentes da lista exigem controle de versão ou bloqueio transacional na API.

Total dos adicionais = soma dos valores da lista. Total de custos = material + mão de obra + adicionais; não duplicar o total em outra coluna. Para adaptar o frontend, converter additionalCosts[].description/value para descricao/valor e fazer o caminho inverso na leitura.

## Limites desta etapa

Não há tabelas de vendas, pagamentos, metas, CRM ou comissões. Quantidade e vencimento são planejamento, sem cronograma de parcelas. O campo de valor da obra e o seletor de status não foram recolocados no cadastro. Sem receita informada, lucro e comissão não podem ser calculados corretamente; a tela atual ainda usa draft.value = 0, o que deve ser corrigido ao integrar.

O app continua persistindo em localStorage (src/services/projects.ts). O fluxo antigo em src/types.ts e src/services/obras.ts não é usado por App.tsx. Nenhum dado demonstrativo é importado automaticamente. Fotos dos detalhes da obra ficam fora deste escopo inicial e precisarão de armazenamento quando essa tela for integrada.

## Aplicação e validação

- Modelo: prisma/schema.prisma; validado com Prisma 6.
- SQL: prisma/migrations/202610200001_mysql_initial/migration.sql, gerado com Prisma e complementado por CHECKs.
- Usar schema MySQL vazio, preferencialmente MySQL 8.4, com utf8mb4. CHECKs exigem MySQL 8.0.16 ou superior: https://dev.mysql.com/doc/refman/8.4/en/create-table-check-constraints.html
- Aplicar o SQL pelo Workbench/cliente MySQL, ou configurar Prisma 6 no backend e usar prisma migrate deploy. Não usar db push para substituir as validações adicionais.
- DATABASE_URL somente no backend: mysql://USUARIO:SENHA@HOST:3306/pg_pinturas. Nunca expor em VITE_ ou no navegador.
- IDs e updatedDate são preenchidos pelo Prisma; SQL direto deve fornecê-los. @updatedAt é uma diretiva do Prisma, não um trigger MySQL.
- Se o esquema anterior já tiver sido aplicado, não reaplicar esta migração: preparar uma migração incremental com preservação dos dados.
- A API ainda precisará de autenticação, autorização por usuarioId/vendedorId, validação, auditoria e transações. Perfil no frontend não substitui autorização no servidor.
- Validação estrutural passou. A execução do SQL e os testes de restrições ainda dependem de um servidor MySQL disponível.
## Usuário é o vendedor

Não há tabela separada Vendedor. Todos ficam em Usuario: vários com perfil VENDEDOR e um único ADMINISTRADOR. O cadastro comum usa VENDEDOR por padrão. usuarioId na obra identifica o autor; vendedorId aponta para a mesma tabela Usuario e identifica o responsável (pode coincidir com o autor).

O índice funcional Usuario_administrador_unico da migração impede um segundo administrador, inclusive se a conta existente estiver desativada. Esse índice não é representado pelo schema Prisma: preservá-lo nas futuras migrações. A criação inicial do administrador deve ser feita uma única vez por configuração protegida do backend, com senha escolhida e hash gerado, sem senha padrão. A regra do banco limita a no máximo um; garantir a existência e impedir desativação/exclusão/rebaixamento do único administrador depende da API, ainda não implementada.

O nome físico do campo de hash é senha, conforme o SQL editado; no Prisma permanece passwordHash com @map("senha"). Continua sendo hash, nunca senha em texto puro.

Referência do índice funcional: https://dev.mysql.com/doc/refman/8.4/en/create-index.html
