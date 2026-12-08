# Arquitetura inicial — PG Pinturas

## Escopo atual do banco

Os modelos ativos são Usuario, Empresa, Obra e Auditoria. O login usa o nome cadastrado e senha protegida por scrypt. O e-mail identifica a conta no cadastro. O cliente fica dentro da obra, sem tabela própria. Outros custos são armazenados em JSON junto à obra.

Usuários podem cadastrar várias obras e atuar como vendedores responsáveis. Consulte [o modelo do banco](database.md), prisma/schema.prisma e o SQL inicial em prisma/migrations.

## Aplicação atual

React + TypeScript com autenticação e persistência de obras pela API Express/Prisma/MySQL. Veja conexao.md para configurar e executar. As telas de vendas, clientes, CRM e comissões ainda demonstram funcionalidades futuras, fora do banco inicial.

## Autenticação e acesso

O superadministrador cria contas operacionais e redefine senhas de terceiros. Cada usuário autenticado pode alterar a própria senha em Configurações. As novas senhas são permanentes. Sessões expiram em oito horas e são revogadas em operações de senha conforme descrito em [Conexão MySQL](conexao.md). A API aplica permissões por perfil e empresa, bloqueio de contas e auditoria administrativa.
