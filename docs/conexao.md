# Conexão MySQL

O login, cadastro de vendedores, perfil e obras usam a API Express com Prisma 6. Dados demonstrativos e obras antigas do localStorage não são importados.

## Configuração

1. Abra `.env` na raiz de `pg`. SESSION_SECRET já foi gerado localmente. Preencha DATABASE_URL: `mysql://USUARIO:SENHA@HOST:3306/pg_pinturas`. Codifique caracteres especiais das credenciais com percent-encoding. Nunca use VITE_DATABASE_URL.
2. Use MySQL 8.0.16 ou superior, preferencialmente 8.4. Para banco vazio, execute `npm run db:deploy`. Não use db push, pois a migração contém restrições adicionais.
3. Se o SQL inicial já foi aplicado manualmente, confira se estrutura e restrições correspondem exatamente à migração. Somente nesse caso, registre o histórico com `npx prisma migrate resolve --applied 202610200001_mysql_initial`; não reaplique o SQL. Um banco com esquema antigo exige migração incremental.
4. Execute `npm run db:generate`.
5. Para criar o único administrador, configure ADMIN_NAME, ADMIN_EMAIL e ADMIN_PASSWORD no .env e execute `npm run db:admin`. Senha: 8 a 128 caracteres. Remova ADMIN_PASSWORD após a criação. O comando não modifica um administrador existente.
6. Execute `npm run dev` e abra `http://localhost:5173`. A API fica em 127.0.0.1:3001, acessada pelo proxy /api do Vite. A origem precisa corresponder a APP_ORIGIN.

O arquivo .env está ignorado pelo Git. .env.example contém apenas exemplos.

## Regras implementadas

- Cadastro público cria somente VENDEDOR. O perfil vem do servidor.
- Senhas usam scrypt com salt aleatório. Sessão assinada de 8 horas em cookie HttpOnly/SameSite=Strict. Em produção, cookie Secure exige HTTPS. O usuário é consultado a cada requisição, incluindo perfil e desativação.
- Escritas exigem Origin igual a APP_ORIGIN. Login e cadastro possuem limite de tentativas.
- Administrador acessa todas as obras ativas. Vendedor acessa somente obras que criou ou pelas quais é responsável. Autoria vem da sessão. Vendedor só pode selecionar a si próprio como responsável; administrador pode selecionar qualquer vendedor ativo.
- Custos adicionais são strings decimais em JSON. API valida datas, limites, duplicidade de IDs e valores. Atualizações exigem updatedAt e retornam 409 quando outra atualização alterou a versão.
- Nome do perfil pode ser atualizado no banco. Fotos ainda não têm armazenamento.

## Validação e limites

`npm test` verifica HTTP com um substituto controlado do Prisma: senha, sessão, origem, autoria, permissões, desativação, conflito de versão e validações financeiras. Não substitui teste contra MySQL. `npm run build` compila TypeScript e a interface.

Após configurar MySQL, `GET /api/health` deve responder 200 após SELECT 1. Valide cadastro, login, criação de obra e releitura após reiniciar o sistema. Nenhuma migração foi executada automaticamente.

O banco não possui receita, status operacional, recebimentos, metas ou fotos. O formulário mostra custos e informa que lucro/comissão estão indisponíveis. As demais telas comerciais e os indicadores da Home ainda possuem dados demonstrativos.

A auditoria npm ainda aponta a dependência de desenvolvimento deepmerge-ts trazida pelo Prisma 6. A correção automática exige mudança para Prisma 7; essa migração de versão não foi aplicada.

## Produção

Execute npm run build, configure NODE_ENV=production e APP_ORIGIN com a URL HTTPS pública, depois npm start. A API serve dist e escuta 127.0.0.1:3001: use proxy reverso local para HTTPS. SESSION_SECRET deve ser aleatório, ter pelo menos 32 caracteres e permanecer estável entre reinícios. Alterá-lo invalida as sessões. npm run preview não inicia a API.

Referências: [Prisma CLI 6](https://docs.prisma.io/docs/orm/v6/reference/prisma-cli-reference), [Express 5](https://expressjs.com/en/guide/error-handling/).
