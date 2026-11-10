# Arquitetura inicial — PG Pinturas

## Escopo atual do banco

Somente Usuario (login com nome, e-mail e senha protegida por hash) e Obra (cliente, endereço, datas, custos e informações do cadastro). O cliente fica dentro da obra, sem tabela própria. Outros custos são uma lista JSON de pares descrição/valor dentro da obra.

Usuários podem cadastrar várias obras e atuar como vendedores responsáveis. Consulte [o modelo do banco](database.md), prisma/schema.prisma e o SQL inicial em prisma/migrations.

## Aplicação atual

React + TypeScript com autenticação e persistência de obras pela API Express/Prisma/MySQL. Veja conexao.md para configurar e executar. As telas de vendas, clientes, CRM e comissões ainda demonstram funcionalidades futuras, fora do banco inicial.

## Integração seguinte

Implementar backend MySQL, autenticação por e-mail/senha, sessão e autorização no servidor. Conectar os cadastros de usuário e obra à API. Credenciais do banco ficam exclusivamente no servidor. Aplicar desativação lógica e auditoria. A migração inicial foi preparada para banco vazio e não executada em servidor real.
