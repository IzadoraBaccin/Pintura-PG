# Arquitetura inicial — PG Pinturas

## Domínios

O fluxo comercial é imutável: **Cliente → Oportunidade → Venda → Obra (opcional)**. Venda e obra são entidades diferentes; uma venda de material não cria uma obra e os recebimentos nunca são confundidos com faturamento.

## Aplicação atual

- React + TypeScript: interface responsiva com estados vazios.
- Dados de exemplo removidos. Indicadores exibem “—” enquanto não há dados conectados; listas exibem estados vazios.
- Serviços: devem ser a única porta de acesso aos dados quando a API for conectada. A gravação local de obras foi removida e nenhum formulário informa sucesso sem persistência real.

## Backend de produção

- MySQL escolhido para a integração. Prisma, conforme `prisma/schema.prisma`.
- Auth.js ou provedor equivalente para identidade.
- RBAC no servidor: administrador tem escopo global; vendedor só consulta e altera registros vinculados ao próprio `sellerId`.
- Soft delete para dados comerciais e financeiros.
- Auditoria para alteração de valores, status, pagamentos, custos e comissões.

## Próximas entregas técnicas

1. Criar API e migração do banco.
2. Autenticação real e middleware de autorização.
3. Conectar clientes e oportunidades ao banco.
4. Conectar fluxo de venda, parcelas e comissão.
5. Conectar obra, atualizações, fotos, custos e alertas.
