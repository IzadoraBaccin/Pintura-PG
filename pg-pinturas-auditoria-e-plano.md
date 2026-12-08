# PG Pinturas — auditoria e plano de evolução SaaS

Documento para revisão técnica no chat. A primeira parte reproduz a auditoria original e descreve o estado observado na época. A segunda registra o pedido de evolução e suas restrições. A terceira consolida o plano técnico após a inspeção do código e das alterações locais do fluxo de obras. Em caso de diferença entre a regra antiga e a regra aprovada para a evolução, usar o pedido e o plano como referência.

A Entrega 1 foi implementada e validada com 12 testes automatizados, verificação TypeScript e build de produção. A Parte 4 registra o trabalho realizado e as verificações pendentes. As Partes 1 a 3 preservam o histórico anterior à implementação.

## Parte 1 — Auditoria técnica original

# Auditoria técnica do PG Pinturas
**Data da análise: 17 de novembro de 2026**

## A. Resumo do sistema atual

O PG Pinturas registra e acompanha obras de pintura. O núcleo operacional é login, cadastro de vendedores, atualização de nome do usuário, consulta de vendedores e criação e consulta de obras no MySQL. A edição existe na API e ainda não está exposta no navegador. O cadastro inclui cliente, endereço, datas, responsáveis, fotos, custos e condições de pagamento planejadas. CRM, vendas, recebimentos, comissões liquidadas e metas ainda não possuem dados operacionais próprios.

A auditoria considerou o workspace atual, inclusive a alteração local que aceita salvar obra com valor contratual em branco. Consultas somente de leitura confirmaram duas tabelas de aplicação, uma conta ativa por perfil e uma obra ativa com valor informado e lucro líquido nulo. Os 11 testes existentes passaram. A auditoria não alterou dados, migrações ou código e não percorreu as jornadas no navegador.

### Fluxo de uso

1. O React inicia em App.tsx e consulta GET /api/auth/me para restaurar a sessão. Sem sessão, mostra Login.
2. O usuário informa e-mail, senha e perfil. O servidor valida as credenciais e o perfil do banco e emite o cookie. O cadastro público cria e autentica um vendedor.
3. App.tsx carrega obras autorizadas e vendedores ativos. As listas ficam na memória do React e alimentam Home, Obras, Nova obra e Notificações.
4. ProjectForm mantém um rascunho em cinco etapas. Após validação, persistProject() envia JSON a POST /api/projects. O servidor valida, associa o autor da sessão e grava via Prisma.
5. A API transforma o registro em ProjectRecord. App.tsx atualiza a lista, mostra confirmação e navega para Obras. Nova sessão volta a consultar o banco.

### Tecnologias e execução

- Frontend: React 19, TypeScript 5.9, Vite, CSS por tela, Lucide React e gráficos SVG próprios. Estado com useState, useEffect e useRef. Rotas por hash, sem roteador de terceiros.
- Backend: Node.js ESM, Express 5, Zod, cookie-parser, express-rate-limit e jose. Prisma Client 6.19.3 para MySQL.
- Comunicação: request() usa JSON e cookie de mesma origem em URLs relativas a /api. No desenvolvimento, Vite encaminha para 127.0.0.1:3001. APP_ORIGIN governa a origem aceita para alterações.
- Ambiente: DATABASE_URL, SESSION_SECRET, APP_ORIGIN e PORT opcional. O servidor abre a conexão antes de escutar e encerra o cliente Prisma ao desligar.
- Desenvolvimento: com dependências e Prisma Client disponíveis e ambiente configurado, npm run dev inicia a API e o Vite. A interface costuma abrir na porta 5173. Se PORT mudar, ajustar o proxy em vite.config.ts.
- Produção: npm run build gera dist. Com NODE_ENV=production, npm start serve a API e o frontend compilado em loopback. A publicação prevista usa proxy reverso HTTPS. npm run preview serve apenas a prévia do frontend.
- Bootstrap: server/create-admin.js cria o primeiro administrador, usando configuração do ambiente. A auditoria não executou esse script.
- Dependências externas do navegador: ViaCEP para consulta do CEP e IBGE para sugestões de municípios do Paraná. Ambos os fluxos permitem preencher endereço manualmente após falha.

## B. Inventário de funcionalidades

| Funcionalidade | Estado atual | Arquivos envolvidos | Origem dos dados | O que falta |
|---|---|---|---|---|
| Login, registro e sessão | IMPLEMENTADA | src/login.tsx, src/services/api.ts, server/app.js, server/passwords.js | Usuario, cookie, memória React | Recuperação, troca de senha e revogação central |
| Home | PARCIALMENTE IMPLEMENTADA | src/home.tsx, src/App.tsx | Obras reais, métricas comerciais fixas | Indicadores operacionais |
| Clientes | APENAS VISUAL | src/clientes.tsx | Lista vazia | Entidade própria, CRUD, filtros ativos |
| CRM | APENAS VISUAL | src/crm.tsx | Funil vazio em memória | Oportunidades, persistência, probabilidades e agregação |
| Vendedores | PARCIALMENTE IMPLEMENTADA | src/vendedores.tsx, src/services/api.ts, server/app.js | Usuario com perfil VENDEDOR | Administração, métricas e restrição da listagem |
| Lista e detalhe de obras | IMPLEMENTADA | src/obras.tsx, src/App.tsx, server/projects.js | Obra e Usuario | Status, edição visível, pagamentos |
| Cadastro de obra | IMPLEMENTADA | src/nova-obra.tsx, src/project-validation.ts, src/services/projects.ts, server/projects.js | Rascunho React e MySQL | Rascunho persistente e idempotência |
| Edição de obra | PARCIALMENTE IMPLEMENTADA | server/app.js, src/services/projects.ts | MySQL e updatedAt | Formulário e tratamento de conflitos na interface |
| Arquivamento/exclusão | NÃO IMPLEMENTADA | prisma/schema.prisma, server/app.js | Campo deleteObraDate consultado | Operação e auditoria |
| Fotos | IMPLEMENTADA | src/components/ProjectPhotos.tsx, src/obras.tsx, server/projects.js | JPEG em JSON no MySQL | Separar mídia da listagem e verificar câmera móvel |
| Nova venda | APENAS VISUAL | src/vendas.tsx | Texto fixo | Formulário, vínculo e persistência |
| Financeiro, DRE e gráfico | APENAS VISUAL | src/financeiro.tsx, src/data/financial-indicators.ts, src/components/FinancialChart.tsx | Constantes zeradas | Recebimentos, despesas, agregações e períodos |
| Comissão prevista no cadastro | IMPLEMENTADA | src/nova-obra.tsx, src/project-finance.js | Dados da obra e tipo de comissão | Regras de liquidação e persistência do resultado |
| Comissões e fechamento | APENAS VISUAL | src/comissoes.tsx | Valores zerados | Apuração, liberação, pagamento e histórico |
| Metas | APENAS VISUAL | src/home.tsx, src/components/MonthlyGoal.tsx | Meta e realizado iguais a zero | Configuração e apuração por empresa ou vendedor |
| Relatórios e desempenho por vendedor | NÃO IMPLEMENTADA | src/vendedores.tsx, src/financeiro.tsx | Sem agregações | Indicadores por período e exportação |
| Perfil e configurações | PARCIALMENTE IMPLEMENTADA | src/system-screens.tsx, src/App.tsx, server/app.js | Usuario e memória React | Foto, e-mail, senha e preferências |
| Notificações | PARCIALMENTE IMPLEMENTADA | src/system-screens.tsx, src/App.tsx | Vencimentos planejados de obras reais | Baixa, histórico, leitura e envio |
| Multiempresa / SUPERADMIN | NÃO IMPLEMENTADA | prisma/schema.prisma, server/app.js, server/projects.js | Dados num domínio global | Empresas, vínculos, isolamento, marca e administração central |
| PWA / offline | NÃO IMPLEMENTADA | index.html, vite.config.ts, src/main.tsx | Aplicação web responsiva | Manifesto, service worker, armazenamento e sincronização |
| Câmera, publicação e jornada real ponta a ponta | NÃO VERIFICADA | Frontend, API, infraestrutura | Inspeção de código e testes existentes | Verificação manual e integração real |

### Telas e ações

- **Login e cadastro:** e-mail, senha, alternância de visibilidade e perfil selecionado no login. O cadastro acrescenta nome e cria somente vendedor. POST /api/auth/login e POST /api/auth/register. Formulário sinaliza erro e bloqueia reenvio durante a requisição. A restauração usa GET /api/auth/me.
- **Home:** saudação, avatar, perfil, contagem e lista reais de obras autorizadas, atalho Nova obra e abertura de detalhes. Vendas e comissão liberada são constantes zeradas. A meta mostra o mês do navegador e recebe meta e realizado iguais a zero.
- **Clientes:** campo de busca, botão de vendedor e tabela de cliente, cidade, responsável e última oportunidade. Busca e filtro sem ação. Novo cliente mostra aviso. A lista vazia não extrai os clientes armazenados dentro das obras.
- **CRM:** etapas Prospecção, Orçamento, Negociação e Aguardando aprovação. Colunas vazias, probabilidades e totais zerados. A função move() pode mover um item para a etapa seguinte em memória, mas o fluxo atual não fornece itens. Nova oportunidade mostra aviso.
- **Vendedores:** mostra contagem e nomes obtidos de GET /api/users/sellers. Sem botões de gestão ou indicadores. O menu do vendedor omite esta tela, mas o hash e o endpoint a tornam acessível a usuários autenticados dos dois perfis.
- **Obras:** busca local por nome da obra ou cliente e filtro por nome do vendedor. Cartão abre detalhe com cliente, endereço, custos, contrato, responsáveis, observações e fotos. Nova obra abre o formulário. O detalhe reutiliza a lista carregada, sem endpoint por ID. Callbacks de atualização existem, mas não há ação de edição ou exclusão.
- **Nova obra:** Cliente, Informações, Financeiro, Responsáveis e Comissão. Próximo valida a etapa, Voltar reapresenta o rascunho, Cancelar volta à lista e Adicionar Obra salva. Preparação das fotos e salvamento bloqueiam avanço e retorno. Cancelar, desmontar a tela ou recarregar perde o rascunho.
- **Nova venda:** orienta que o cadastro está em desenvolvimento. O botão Como cadastrar uma obra só mostra um aviso. Sem campos ou chamadas.
- **Financeiro:** A receber, Vencido, Recebido, Custos, gráfico em rosca, próximos vencimentos e DRE simplificada. Os valores são fixos. Este mês é um botão sem ação. A tela não recebe a lista de obras nem chama uma API própria.
- **Comissões:** título varia por perfil. Prevista, liberada e pendente ficam zeradas e a tabela permanece vazia. Filtro de mês sem ação. Fechar comissão aparece desabilitado ao administrador. A comissão da obra não alimenta esse painel.
- **Metas, gráficos e relatórios:** meta como cartão da Home e gráfico na tela Financeiro. Sem tela de metas, séries por período ou vendedor, comparativos, relatórios ou exportação.
- **Perfil e configurações:** avatar com foto ou iniciais, perfil atual, nome completo e sair. A interface diz “nesta sessão”, mas PATCH /api/auth/me grava o nome em Usuario.name. A exibição de photoUrl funciona se houver foto cadastrada, sem edição pela interface. Sair chama POST /api/auth/logout.
- **Notificações:** o sino abre a lista de obras com data de vencimento, ordenada pela data, incluindo datas passadas e futuras. Cada item abre a obra. O indicador do sino compara parcelas pagas e planejadas, mas parcelas pagas vêm sempre como zero. Sem estado lido, envio, persistência própria ou push.

O modo ?preview=1 só existe em desenvolvimento. Cria uma sessão administrativa visual, pula as consultas de obras e vendedores e bloqueia o salvamento de obras. As telas incompletas usam listas vazias ou valores fixos, sem operação offline.

## C. Estrutura técnica

| Caminho | Responsabilidade |
|---|---|
| index.html, src/main.tsx, src/global.css | Entrada, montagem React e estilos globais responsivos |
| src/App.tsx, src/app-types.ts, src/navigation.ts | Sessão visual, menus, rotas hash, listas compartilhadas e avisos |
| src/login.tsx, src/home.tsx, src/system-screens.tsx | Login, Home, configurações e notificações |
| src/obras.tsx, src/nova-obra.tsx | Listagem, detalhe e cadastro em etapas |
| src/project-model.ts, src/project-validation.ts | Contrato de obra, rascunho, validação e normalização |
| src/project-finance.js, src/project-finance.d.ts | Fórmulas por obra e tipos TypeScript |
| src/services/api.ts, src/services/projects.ts | Cliente HTTP, sessão, vendedores e obras |
| src/components/, src/utils/money.ts | Componentes de apresentação, entrada monetária, moeda e fotos |
| src/clientes.tsx, src/crm.tsx, src/vendas.tsx, src/financeiro.tsx, src/comissoes.tsx, src/vendedores.tsx | Módulos comerciais, financeiros e equipe |
| server/index.js, server/app.js | Inicialização, configuração, HTTP, autenticação, autorização e rotas |
| server/projects.js, server/passwords.js, server/create-admin.js | Contrato de obra, senhas e bootstrap do administrador |
| server/*.test.js | Testes HTTP com substituto do Prisma e testes unitários |
| prisma/schema.prisma, prisma/migrations/ | Modelo ativo e SQL versionado |
| docs/, docs/sql-anterior/ | Documentação, capturas e proposta histórica de banco |
| src/services/obras.ts, src/types.ts, src/data/works.ts, src/data/sellers.ts | Serviço legado via localStorage, tipos e listas fora do fluxo ativo |
| package.json, package-lock.json, vite.config.ts, tsconfig*.json | Scripts, dependências, proxy e compilação |

### API

| Método e rota | Função |
|---|---|
| GET /api/health | Público. SELECT 1 no banco |
| POST /api/auth/login | Público, limitado por tentativas. Verifica senha, perfil e estado da conta |
| POST /api/auth/register | Público, limitado por tentativas. Cria vendedor ativo |
| POST /api/auth/logout | Limpa o cookie |
| GET /api/auth/me | Autenticado. Devolve ID, nome, e-mail, perfil e foto |
| PATCH /api/auth/me | Autenticado. Atualiza o nome da conta atual |
| GET /api/users/sellers | Autenticado. ID e nome de vendedores ativos |
| GET /api/projects | Autenticado. Obras ativas autorizadas, em ordem decrescente de criação |
| POST /api/projects | Autenticado. Valida campos, vendedor e autoria da sessão |
| PUT /api/projects/:id | Autenticado. Valida acesso e versão. HTTP 409 em conflito |

## D. Banco de dados e cadastro de obras

### Estrutura confirmada

**Usuario:** id é chave primária CUID gerada pelo Prisma. name e email são VARCHAR(191) obrigatórios. email é único. passwordHash é o nome lógico do campo físico senha, VARCHAR(255) obrigatório. photoUrl é texto opcional. perfil é ADMINISTRADOR ou VENDEDOR, com padrão VENDEDOR. createdDate registra criação, updatedDate é atualizado pelo Prisma e deleteUserDate permite desativação lógica. obrasCriadas e obrasResponsavel são relações inversas no Prisma.

**Obra:** id é chave primária CUID. usuarioId é FK obrigatória do autor e vendedorId é FK opcional do responsável. Ambas referenciam Usuario, são indexadas separadamente e têm ON DELETE RESTRICT e ON UPDATE CASCADE. nomeCliente, telefoneCliente e nomeObra são obrigatórios. cep, cidade, rua, numeroImovel, bairro, pintorResponsavel e observacoes são textos opcionais. dataInicio, previsaoTermino e dataVencimento são DATE opcionais. custoMaterial e custoMaoObra são DECIMAL(14,2) obrigatórios com padrão zero. valorObra e lucroLiquido são DECIMAL(14,2) opcionais. outrosCustos é JSON obrigatório com padrão de lista vazia. fotos é JSON opcional. quantidadeParcelas é inteiro com padrão 1. formaPagamento é PIX, TRANSFERENCIA, BOLETO, CARTAO ou DINHEIRO. tipoComissao é CAPTADA ou REPASSADA. createdDate, updatedDate e deleteObraDate registram datas de controle.

**Restrições e migrações:** índice único funcional Usuario_administrador_unico limita a um administrador global, inclusive se desativado. Está no SQL e no banco, embora ausente no schema Prisma. O MySQL valida campos de identificação preenchidos, telefone de 10 ou 11 dígitos, CEP opcional de oito dígitos, ordem das datas, custos não negativos, quantidade de parcelas positiva, valor bruto nulo ou não negativo e outrosCustos como array. A migração inicial cria as tabelas. As outras três acrescentam valorObra, lucroLiquido e fotos. As colunas existem no banco consultado. Não foi encontrada a tabela _prisma_migrations e o histórico de aplicação dos scripts não pôde ser confirmado. O servidor atual resolve nomes de tabela sem distinguir maiúsculas de minúsculas e apresenta nomes físicos minúsculos. Conferir a capitalização ao transferir o banco.

**SQL histórico:** docs/sql-anterior/ inclui proposta com clientes, vendedores, vendas, pagamentos, despesas, comissões, atualizações de obra, custos adicionais e fotos como tabelas próprias. Essas tabelas não estão no schema ativo consultado.

### Campos de Nova obra

| Campo | Interface, preenchimento e validação | Banco e comportamento posterior |
|---|---|---|
| Nome do cliente | Etapa 1. Obrigatório, letras, marcas Unicode e espaços no frontend, até 191 caracteres. A API exige texto preenchido | nomeCliente. Cópia independente em cada obra. Aparece na busca e no detalhe |
| Telefone | Etapa 1. Máscara e exatamente 10 dígitos no frontend. API remove máscara e aceita 10 ou 11 | telefoneCliente. Texto numérico exibido no detalhe |
| Nome e ID da obra | Etapa 2. Nome obrigatório até 191. UUID criado no frontend é descartado na criação pela API | nomeObra e id CUID do Prisma |
| CEP | Etapa 2. Opcional. Oito dígitos acionam ViaCEP. Há fallback manual e opção de tentar novamente | cep sem máscara. Ausência vira NULL |
| Cidade, rua, número e bairro | Etapa 2. Sugestões do IBGE para o Paraná. Preenchimento livre salvo número restrito a dígitos na UI. Limites 150, 200, 50 e 150 caracteres | cidade, rua, numeroImovel e bairro. Vazios ficam NULL. Sem estado ou complemento próprios |
| Início e previsão de término | Etapa 2. Datas opcionais de calendário válidas, previsão igual ou posterior ao início | dataInicio e previsaoTermino. Sem conclusão efetiva |
| Fotos | Etapa 2. Galeria ou câmera compatível, até 5 JPG/PNG/WebP de até 20 MB cada. Conversão no navegador para JPEG com maior lado até 1.600 px e até 1,4 milhão de caracteres. Prévia e remoção | fotos JSON/base64. API verifica quantidade, formato, tamanho e prefixo JPEG. Retorna na lista e aparece no detalhe |
| Valor total | Etapa 3. Digitado em reais, até duas casas, positivo se preenchido. Pode ficar vazio. API aceita zero | valorObra. Em branco, frontend envia null e a leitura usa value: 0 com valueInformed: false |
| Material e mão de obra | Etapa 3. Totais manuais não negativos com duas casas. Começam em zero | custoMaterial e custoMaoObra. Sem itens de material, horas ou prestadores vinculados |
| Custos adicionais | Etapa 3. Botões para adicionar e remover. Descrição até 255 caracteres, valor positivo e até 200 itens, cada qual com ID único. Rascunho de gasto ainda não adicionado bloqueia avanço | outrosCustos com id, descricao e valor decimal como texto. Total recalculado |
| Quantidade de parcelas | Etapa 3. Inteiro entre 1 e 2.147.483.647 | quantidadeParcelas. Nenhuma linha de parcela é criada |
| Vencimento | Etapa 3. Data opcional de calendário | dataVencimento. Alimenta notificações planejadas |
| Forma de pagamento | Etapa 3. Pix, Transferência, Boleto, Cartão ou Dinheiro | formaPagamento. Informação contratual, sem recebimento |
| Vendedor | Etapa 4. Administrador pode escolher vendedor ativo ou vazio. Vendedor inicia selecionado em si mesmo e pode deixar vazio | vendedorId. Autor é usuarioId da sessão, independentemente do responsável |
| Pintor e observações | Etapa 4. Textos opcionais, limites 150 e 10.000 caracteres | pintorResponsavel e observacoes. Vazios ficam NULL |
| Origem da comissão | Etapa 5. Captada ou repassada. Percentual e comissão aparecem com valor contratual presente | tipoComissao. Valor calculado em reais não é persistido |
| Taxa Contour e margem bruta | Etapa 5. Calculadas e exibidas na revisão, em branco sem valor contratual | Sem coluna. Recalculadas na leitura da obra |
| Lucro líquido | Sem campo ou cálculo no formulário. Rascunho netProfit inicia null | API aceita decimal assinado e persiste lucroLiquido. Detalhe não exibe |
| Status | Sem seletor. Rascunho A iniciar, leitura da API Não informado | Sem coluna. paidInstallments também não é persistido e volta como zero |

Os campos do rascunho podem ser ajustados antes de salvar. Após salvar, o frontend oferece leitura. Edição completa existe via PUT com autorização e controle de versão.

**Exemplo:** obra sem valor contratual, com R$ 2.000 de material, R$ 3.000 de mão de obra e R$ 1.000 de adicionais. O resumo calcula R$ 6.000 de custos e mantém Contour, margem, parcela monetária e comissão em branco. normalizeProject() limpa textos e normaliza telefone, CEP e adicionais. persistProject() envia value: null. projectSchema valida; projectData() transforma o payload e a API grava usuarioId da sessão. projectView() retorna valueInformed: false e a interface recalcula os gastos na próxima leitura.

**Operações:** GET filtra obras ativas e autorizadas. POST grava dados associados à sessão. PUT atualiza dentro de transação se id, escopo, atividade e updatedDate coincidirem com a versão recebida. A API devolve 409 em conflito. O PUT recebe o registro completo e pode limpar opcionais ou adicionais omitidos. Fotos são exceção: omitir photos preserva; enviar [] remove. Não há endpoint de exclusão. Conta é criada pelo registro ou bootstrap e atualizada no próprio nome via PATCH.

## E. Regras financeiras

| Regra | Fórmula e implementação |
|---|---|
| Bruto contratado | Valor digitado e persistido em valorObra. Sem derivação a partir dos gastos |
| Adicionais | Soma dos itens. Calculada em calculateProjectFinance(), sumCosts() e projectView() |
| Total de custos | Material + mão de obra + adicionais. Contour fica fora deste subtotal |
| Contour | 1,5% do bruto positivo. Em centavos, divisão inteira de (valor × 15 + 500) por 1000 |
| Margem bruta | Bruto − total de custos − Contour. Pode ficar negativa |
| Lucro líquido | Sem fórmula operacional. Aceito como campo opcional via API |
| Comissão | 35% da margem para captada, 10% para repassada, arredondados ao centavo. Não há piso em zero |
| Parcelas | Divisão inteira do bruto em centavos pela quantidade. O resto é adicionado à última parcela |
| Bruto ausente | Custos continuam calculados. Valor total, taxa, margem e parcelas monetárias são nulos. Cadastro deixa valor e percentual de comissão em branco |
| Pagamentos | Não há baixa, saldo, conciliação ou estorno. Quantidade, data e forma são planejadas |

As fórmulas estão em src/project-finance.js, nas funções calculateProjectFinance() e calculateProjectCommission(). O cálculo financeiro por obra usa BigInt em centavos e devolve números. Exemplo de obra de R$ 10.000 com R$ 6.000 de custos: Contour R$ 150, margem R$ 3.850, comissão captada R$ 1.347,50 e repassada R$ 385. Em três parcelas, R$ 3.333,33 + R$ 3.333,33 + R$ 3.333,34.

### Indicadores, metas e relatórios

- MonthlyGoal recebe meta zero e realizado zero na Home de ambos os perfis. Com valor positivo informado, usaria realizado/meta × 100 limitado a 0–100%, e max(meta − realizado, 0) como restante. O mês vem do navegador. Nenhum modelo associa metas à empresa ou ao vendedor.
- Não há faturamento bruto agregado por vendedor, lucro por vendedor, despesas por vendedor ou comparação. valorObra, vendedorId e os custos por obra são insumos, mas o sistema não distingue período de contratação, competência ou caixa.
- FinancialChart usa quatro indicadores fixos de financial-indicators.ts. Cada fatia é o valor do indicador dividido pela soma de todos, quando positiva. A soma mistura a receber, vencido, recebido e custos, e não representa uma receita ou lucro.
- A DRE de financeiro.tsx soma constantes de materiais/mão de obra, despesas/comissões e resultado operacional para exibir a suposta receita líquida. A porcentagem recebida divide o recebido pelo total. Sem dados operacionais, séries ou filtros.
- Não há relatório consolidado, relatório individual, exportação ou endpoint de agregação. Administrador consulta todas as obras ativas. Vendedor consulta obras autorizadas. Ambos veem a meta fixa e comissões vazias.

## F. Problemas e limitações

### Segurança, perfis e sessão

- ADMINISTRADOR vê e pode editar todas as obras ativas. VENDEDOR acessa obras em que é autor ou responsável. Reatribuir obra não elimina o acesso do autor. A API permite ao vendedor indicar a si mesmo ou limpar o responsável de uma obra acessível, o que pode fazer com que perca acesso. Não há trilha da alteração.
- A projeção financeira das obras é a mesma para ambos os perfis. Financeiro e Vendedores somem do menu do vendedor, mas os hashes das rotas não têm guarda por papel. A listagem de vendedores devolve nomes reais a qualquer usuário autenticado. Financeiro só exibe constantes hoje.
- Senhas são protegidas por scrypt com salt aleatório e comparação em tempo constante. API valida 8–128 caracteres e publicUser() exclui o hash. O JWT HS256 dura oito horas e usa cookie HttpOnly, SameSite=Strict e Secure em produção. O servidor valida emissor e público e relê a conta para cada requisição. Logout limpa o cookie, sem revogação central. Alterar senha não invalida JWT já emitido.
- Registro público cria vendedor ativo sem convite, aprovação ou verificação de e-mail. Login e registro têm limitação de tentativas. Requisições de alteração passam por validação de origem. O comportamento do limitador atrás do proxy reverso não foi verificado.
- Não há troca ou recuperação de senha pela aplicação, gestão de sessões, edição de e-mail/foto ou administração completa de contas.

### Inconsistências e riscos técnicos

| Achado | Efeito |
|---|---|
| UI exige 10 dígitos, API/MySQL aceitam 10 ou 11 | Telefones móveis válidos podem ser rejeitados no cadastro |
| UI exige valor positivo quando informado, API/MySQL aceitam zero | Um registro via API pode ter valor zero informado e margem negativa |
| Comissão aceita base negativa e API aceita lucro líquido livre, inclusive sem valor bruto | Painéis precisam de regra financeira consistente antes de agregações |
| PUT completo com defaults para opcionais | Clientes que enviam apenas campos alterados podem apagar valores. Fotos têm tratamento especial |
| POST sem chave de idempotência | Nova tentativa após perda da resposta pode duplicar obra |
| Fotos base64 no retorno da lista | Aumenta tráfego e memória. Lazy loading no detalhe não reduz o JSON recebido |
| Promise.all acopla vendedores e obras | Uma falha na lista de vendedores também oculta a lista de obras |
| Obras sem paginação e filtro por nome de vendedor | Aumenta tráfego e mistura homônimos no filtro |
| Número só aceita dígitos na tela | Endereços 12A e s/n cabem no banco, mas são rejeitados pela interface |
| Repetição de validações e somas | Regras de identificação, valor e custos podem divergir |
| Sino usa parcelas pagas fixas em zero | Obra paga externamente ainda aparece sinalizada |
| Rascunho e fotos em memória | Sair ou recarregar pode perder dados ainda não salvos |
| Documentação histórica e código legado | docs/database.md e docs/architecture.md incluem descrições antigas. src/services/obras.ts, src/types.ts e listas antigas não participam do fluxo atual |
| Script lint sem configuração rastreada no inventário | Lint não foi executado. Dependências supérfluas não foram confirmadas |

### Multiempresa

Os dados são globais. Não existem cadastro de empresas, empresaId em usuário ou obra, associação de usuários a grupos, isolamento por empresa, marca por organização ou SUPERADMIN. Nome PG Pinturas, logotipo e tema são fixos. A migração para SaaS precisa definir vínculo de usuários, restrição de responsável no mesmo domínio, regras de e-mail, separação do administrador de empresa e do administrador da plataforma, e tratamento do índice que atualmente permite um único administrador global.

### PWA e offline

A aplicação tem viewport e theme-color, sem manifesto ou service worker. Não há IndexedDB, cache controlado pela aplicação, fila, sincronização ou resolução offline. A API envia Cache-Control: no-store. localStorage só aparece no serviço legado sem uso no fluxo ativo. updatedAt protege a concorrência no PUT e pode servir como base para sincronização futura. Instalação como PWA e câmera móvel não foram verificadas.

### Testes

- server/app.test.js: HTTP com substituto do Prisma. Origem no desenvolvimento, validação, hash com salt, autenticação, sessão, autoria, autorização, desativação, conflito de versão e ausência de credenciais nas respostas.
- server/project-finance.test.js: Contour e centavos, parcelamento e resto, parcelas incompletas, contrato e ausência de valor, percentuais de comissão.
- server/project-photos.test.js: validação e mapeamento de fotos, preservação se omitidas em atualização.
- Os 11 testes passaram. Conexão, consultas e estrutura do banco real foram confirmadas em leitura. Não foram verificados nesta auditoria: nova gravação real ponta a ponta, login no navegador, concorrência com escrita no MySQL real, aplicação de migrações em banco limpo, ViaCEP/IBGE em execução, câmera, publicação, lint e build. O valor em branco tem cobertura parcial de cálculo e mapeamento, sem teste completo do formulário até o banco.

## G. Componentes reutilizáveis

| Componente ou serviço | Reaproveitamento |
|---|---|
| Head, Metric, ProfileAvatar | Estrutura visual, métricas e identidade |
| MoneyInput, utils/money.ts | Entrada em reais, separação de vazio e zero e formatação pt-BR |
| CityInput, lógica de CEP | Sugestões e fallback manual. CEP ainda acoplado a ProjectForm e sugestões limitadas ao Paraná |
| ProjectPhotos | Seleção, câmera, compressão e prévia para cadastro e edição |
| MonthlyGoal, FinancialChart | Visualizações parametrizadas, com adequação futura às fontes e denominadores |
| request(), currentUser(), loadProjects(), persistProject() | Serviços autenticados e tratamento comum de erros |
| projectSchema, projectData(), projectView() | Validação e transformação entre frontend, API e banco |
| calculateProjectFinance(), calculateProjectCommission() | Fórmulas por obra, centavos, Contour, parcelas e valor ausente |
| projectAccess(), updatedAt, transação do PUT | Escopo e proteção concorrente para expansão da edição e futura inclusão de empresa |
| App.tsx, navigation.ts | Sessão, layout e navegação. Estado React sem store global externo ou hooks próprios de domínio |

## H. Recomendações técnicas

1. **Definir contratos atuais.** Alinhar telefone, número do imóvel, valor ausente/zero, margem, lucro e comissão negativa. Confirmar acesso autor-ou-responsável e cobrir os fluxos principais com testes ponta a ponta.
2. **Completar obras.** Expor edição e resolução de conflito, definir status e arquivamento, adicionar idempotência e trilha mínima de alterações. Decidir a estrutura de clientes antes de integrar CRM.
3. **Modelar isolamento antes de escalar dados.** Definir empresas, pertencimento, perfis, vínculo de obras e escopo no servidor. Planejar empresa inicial para os dados atuais e substituir deliberadamente a exclusividade global de administrador.
4. **Criar a base financeira.** Modelar contrato, parcelas planejadas, recebimentos, despesas, estornos e eventos de comissão. Separar valor contratado de caixa e definir critérios de margem e DRE.
5. **Conectar metas, notificações e relatórios.** Construir agregações por empresa, vendedor e período. Alimentar avisos por saldo e vencimento real e proteger cada consulta pelo perfil.
6. **Separar instalação de offline.** Primeiro, validar PWA instalável. Depois, decidir dados locais, isolamento entre contas, expiração, descarte no logout, fila idempotente, sincronização e conflitos, incluindo fotos em dispositivos móveis.

## Parte 2 — Pedido original de evolução

# PG SAAS — EVOLUÇÃO FINANCEIRA, METAS E DESEMPENHO DOS VENDEDORES

Você já realizou a auditoria técnica completa do projeto PG Pinturas.

Agora precisamos preparar a evolução do sistema, aproveitando a arquitetura existente e preservando as funcionalidades implementadas.

## CONTEXTO DO PRODUTO

O PG Pinturas está evoluindo para um SaaS multiempresa.

Cada empresa terá:
- Administradores que gerenciam exclusivamente a operação da própria empresa.
- Vendedores que cadastram e acompanham suas obras.
- Indicadores de faturamento, despesas, lucro e desempenho.
- Metas mensais definidas pelos administradores.
- Gráficos e relatórios financeiros.

Existirá um perfil SUPERADMIN, controlado exclusivamente pela proprietária do software.

Somente o SUPERADMIN poderá criar empresas, administradores e vendedores, alterar credenciais e permissões ou desativar usuários.

Administradores poderão consultar os resultados de todos os vendedores de sua empresa e configurar metas e parâmetros comerciais, mas não administrar as contas de acesso.

## OBJETIVO DESTA ETAPA

Preparar uma implementação segura para:

1. Corrigir a fórmula da Taxa Contour.
2. Calcular corretamente despesas e lucro das obras.
3. Gerar indicadores financeiros por obra e vendedor.
4. Criar metas mensais.
5. Criar gráficos comparativos de desempenho.
6. Preparar as regras para futura separação multiempresa.

Não implemente tudo simultaneamente.

Trabalhe por etapas pequenas, com testes e revisão antes de prosseguir.

## ETAPA 1 — REGRAS FINANCEIRAS

A regra oficial da Taxa Contour é:

Taxa Contour = 4% do valor bruto da obra.

O lucro deve seguir a fórmula:

Lucro = Valor bruto da obra − (Materiais + Mão de obra + Custos adicionais + Taxa Contour).

Requisitos:

- Reaproveitar a lógica monetária existente baseada em centavos.
- Arredondar os valores de forma consistente.
- Não duplicar despesas.
- Permitir que o lucro seja negativo.
- Manter o valor bruto opcional, conforme o comportamento atual do cadastro.
- Quando o valor bruto não estiver informado, não inventar lucro nem Taxa Contour.
- Não transformar automaticamente valor ausente em zero.
- Garantir que frontend e backend utilizem regras consistentes.
- Não usar um valor de lucro enviado pelo navegador como fonte financeira confiável.
- Analisar se lucro deve ser calculado sob demanda, persistido ou ambos, justificando a decisão.
- Preservar a integridade dos registros existentes.

ATENÇÃO: a auditoria identificou uma Taxa Contour de 1,5% no código. A regra nova será de 4%.

Também identificou comissão de 35% para obras captadas e 10% para repassadas. Não altere os percentuais de comissão nesta etapa, pois ainda serão validados separadamente.

Antes de editar, identifique todos os locais que dependem da fórmula antiga.

## ETAPA 2 — INDICADORES FINANCEIROS

Precisamos calcular, a partir das obras reais:

- Valor bruto total.
- Total gasto em materiais.
- Total gasto em mão de obra.
- Total de custos adicionais.
- Total das taxas Contour.
- Total geral das despesas.
- Lucro total.
- Quantidade de obras.
- Resultado individual de cada vendedor.

Esses indicadores devem ser disponibilizados em três níveis:

A. Por obra.

B. Por vendedor.

C. Consolidado para a empresa.

Os valores agregados devem ter origem nos dados reais do sistema, e não em constantes demonstrativas.

Antes da implementação, defina o tratamento de obras sem valor bruto, obras com prejuízo, obras sem vendedor e alterações posteriores de valor.

## ETAPA 3 — METAS DOS VENDEDORES

Os administradores poderão definir metas mensais de desempenho para cada vendedor de sua empresa.

O sistema deverá permitir:

- Definir uma meta para determinado vendedor e mês.
- Editar uma meta existente.
- Consultar metas anteriores.
- Visualizar o valor realizado.
- Visualizar o valor restante.
- Visualizar o percentual de cumprimento.
- Comparar a meta com o resultado real.

Não permitir que vendedores alterem suas próprias metas.

Não permitir que administradores criem usuários ou alterem credenciais.

A métrica principal da meta e a data de referência das obras ainda precisam ser confirmadas antes de implementar a apuração definitiva. Não invente essas regras.

## ETAPA 4 — DASHBOARD DO ADMINISTRADOR

O administrador deverá visualizar os dados financeiros consolidados de sua própria empresa.

Indicadores desejados:

- Faturamento bruto.
- Despesas totais.
- Lucro.
- Quantidade de obras.
- Metas do período.
- Valor alcançado.
- Valor restante.
- Percentual de cumprimento.

Também deverá existir uma visão individual por vendedor, contendo:

- Nome do vendedor.
- Quantidade de obras.
- Faturamento bruto.
- Despesas associadas às obras.
- Lucro.
- Meta mensal.
- Percentual de cumprimento.
- Histórico mensal.

O administrador poderá consultar o perfil operacional dos vendedores, mas não modificar suas contas ou permissões de acesso.

## ETAPA 5 — GRÁFICOS

Precisamos de dois gráficos principais.

GRÁFICO 1 — COMPARAÇÃO ENTRE VENDEDORES

Mostrar os resultados dos vendedores em um mesmo período, permitindo comparar os valores atingidos.

Deve ser possível identificar claramente o resultado de cada vendedor e comparar seu desempenho com os demais.

GRÁFICO 2 — PROGRESSO DAS METAS MENSAIS

Mostrar:

- Meta total.
- Valor realizado.
- Valor restante.
- Percentual atingido.

Planejar a visualização tanto da meta consolidada quanto das metas individuais.

Priorizar gráficos responsivos, reutilizáveis e integrados ao React.

Verifique se os componentes SVG existentes podem ser reaproveitados antes de recomendar uma biblioteca nova.

## ETAPA 6 — PERMISSÕES E MULTIEMPRESA

A arquitetura futura terá:

SUPERADMIN:
- Acesso geral à plataforma.
- Cadastro e gerenciamento de empresas.
- Criação e gerenciamento exclusivo de usuários.
- Suporte e manutenção auditados em todas as empresas.

ADMINISTRADOR:
- Gestão operacional da própria empresa.
- Acesso aos números consolidados e individuais.
- Definição e edição de metas.
- Gestão das informações comerciais permitidas.
- Sem autorização para criar, bloquear ou alterar contas.

VENDEDOR:
- Cadastro e acompanhamento das obras autorizadas.
- Acesso aos seus próprios indicadores e metas.
- Sem acesso aos resultados individuais dos demais vendedores.
- Sem permissão para alterar metas ou credenciais de outros usuários.

O isolamento deverá ser implementado no backend, não apenas pela ocultação de menus e botões.

A estrutura multiempresa ainda não está implementada. Portanto, não presuma a existência de Empresa ou empresaId no banco atual.

## ETAPA 7 — PLANO DE IMPLEMENTAÇÃO E TESTES

Antes de modificar o projeto:

1. Inspecione os arquivos atuais relacionados às funcionalidades.
2. Identifique as dependências entre os componentes.
3. Descreva quais arquivos precisarão ser alterados.
4. Identifique quais mudanças exigirão migrações.
5. Separe alterações que podem ser feitas sem banco de dados.
6. Proponha testes unitários e de integração.
7. Explique como preservar os registros existentes.
8. Apresente uma sequência de pequenas entregas.

Priorize:

- Correção e testes da fórmula financeira.
- Reutilização de componentes existentes.
- Preservação do login atual.
- Preservação do cadastro e consulta de obras.
- Compatibilidade com o futuro SaaS multiempresa.
- Ausência de alterações destrutivas.

## RESTRIÇÕES DESTA EXECUÇÃO

Nesta primeira resposta:

- Não altere arquivos.
- Não modifique o MySQL.
- Não execute migrações.
- Não altere usuários ou senhas.
- Não exclua funcionalidades.
- Não execute comandos destrutivos.
- Não faça commit ou push.
- Não implemente funcionalidades ainda.

Entregue primeiro um plano técnico detalhado, com os arquivos envolvidos, a ordem de execução e os testes necessários.

Ao final, identifique a menor primeira implementação segura que poderemos realizar no código, sem precisar modificar o banco de dados.

Aguarde minha autorização para começar a programar.

OBJETIVO: evoluir o PG Pinturas para um SaaS financeiro e comercial multiempresa, aproveitando a implementação atual e garantindo cálculos confiáveis, acesso por perfil e dados reais.

## Parte 3 — Plano técnico após inspeção do código

### 1. Regras financeiras por obra

- `src/project-finance.js` e `src/project-finance.d.ts` concentram a regra compartilhada, hoje com Contour de 1,5%. Calcular 4% do bruto em centavos inteiros, com arredondamento ao centavo por obra. Manter o cálculo de parcelas e o ajuste do resto na última.
- `src/nova-obra.tsx` e `src/obras.tsx` repetem o rótulo de 1,5%. Atualizar a prévia e a consulta para mostrar custos operacionais, Contour, despesas totais e lucro. A prévia de comissão muda em reais conforme o lucro, preservando 35% para captada e 10% para repassada.
- Somar material, mão de obra e os itens de custos adicionais uma vez. O campo `other` já resume esses itens. Despesas totais incluem a Contour conhecida. Lucro = bruto − despesas totais, inclusive quando negativo. Exemplo com bruto de R$ 10.000,00 e custos operacionais de R$ 6.000,00 resulta em taxa de R$ 400,00, despesas de R$ 6.400,00 e lucro de R$ 3.600,00.
- Com bruto ausente, retornar bruto, taxa e lucro como `null` e manter os custos conhecidos. Zero explícito é um caso distinto, aceito pela API atual, com taxa zero e lucro igual ao negativo dos custos. O formulário local exige valor positivo se preenchido.
- `src/project-model.ts`, `src/project-validation.ts` e `src/services/projects.ts` já têm alterações locais para distinguir campo em branco na escrita. Ajustar a leitura, que atualmente expõe zero acompanhado de `valueInformed: false`, e revisar os consumidores em `App.tsx`, `home.tsx` e na prévia.
- `server/projects.js` aceita `netProfit` do cliente, grava em `lucroLiquido` e devolve a coluna. Derivar o lucro no servidor a partir dos valores validados e persistidos e devolver o cálculo em POST, PUT e GET. Omitir lucro do payload do frontend e ignorar o campo enviado por clientes antigos. Preservar em `server/app.js` a proteção de concorrência via `updatedAt` com resposta 409.
- Usar cálculo sob demanda como fonte oficial. Manter a coluna `lucroLiquido` e seus registros legados. Verificar se relatórios externos consultam a coluna antes de deixar de preenchê-la. Se houver exigência de fechamento histórico, tratar snapshots e versão da regra em entrega própria.

### 2. Indicadores financeiros

Criar consulta no backend com os campos necessários de `Obra`, reutilizando a regra compartilhada. Somar em centavos após arredondar a taxa de cada obra. Retornar bruto, materiais, mão de obra, custos adicionais, Contour, despesas, lucro e quantidade nos níveis obra, vendedor e operação.

| Caso | Tratamento proposto |
|---|---|
| Obra sem bruto | Conta como obra, soma custos conhecidos e fica fora dos totais de bruto, taxa e lucro. Exibir a quantidade de obras sem bruto. Se nenhuma tiver bruto, apresentar lucro indisponível. |
| Prejuízo | Somar o valor negativo ao resultado do vendedor e ao consolidado. |
| Sem vendedor | Incluir no consolidado e no grupo Sem vendedor. A autoria do cadastro não atribui resultado comercial. |
| Edição posterior | Refletir os dados atuais, preservando a proteção contra edição concorrente. Resultado histórico fechado depende de regra própria. |
| Exclusão lógica | Filtrar por `deleteObraDate: null`. |

O lucro consolidado é a soma dos lucros apuráveis por obra. As despesas consolidadas incluem os custos conhecidos das obras sem bruto. Administrador vê o consolidado da operação atual e os resultados individuais. Vendedor vê o próprio resultado, atribuído por `vendedorId`. A visibilidade atual de obras, que também aceita autoria, permanece uma regra operacional distinta. O consolidado só representa uma empresa isolada após o vínculo e a autorização multiempresa.

### 3. Metas, painel e gráficos

- Confirmar com o produto a métrica principal e a data de referência da obra antes de implementar a apuração. Definir também a população do consolidado quando houver vendedores sem meta.
- Adicionar metas em `prisma/schema.prisma` com migração, valor e unicidade por vendedor e mês no escopo aplicável. Administradores definem e editam metas autorizadas. Vendedores consultam somente as próprias. Expor histórico, realizado, restante e percentual. A proposta para meta positiva é exibir percentual real, inclusive acima de 100%, e restante mínimo de zero.
- Ligar `src/App.tsx` e `src/services` às novas consultas. Substituir em `src/financeiro.tsx` os dados demonstrativos de `src/data/financial-indicators.ts`. Usar `src/vendedores.tsx` para resultados e histórico individual e `src/home.tsx` para mostrar a meta real. Diferenciar carregamento, ausência de dados e ausência de meta. O esquema de obras tem parcelas planejadas, mas faltam registros de recebimentos para apurar recebido, vencido e a receber.
- Adaptar `src/components/MonthlyGoal.tsx` para receber o mês consultado e servir à visão individual e consolidada. Limitar o preenchimento do gráfico, preservando o percentual real no texto. Reutilizar de `src/components/FinancialChart.tsx` os padrões de SVG responsivo, legenda e acessibilidade. Usar barras horizontais com escala comum, eixo zero e valores em texto para comparar vendedores, inclusive com prejuízo. Os dois gráficos cabem nos componentes React e SVG existentes.

### 4. Permissões e migração multiempresa

O esquema atual tem `Usuario`, `Obra` e dois perfis. Administradores consultam toda a operação, `/api/users/sellers` lista vendedores ativos globalmente e `/api/auth/register` permite cadastro público de vendedores.

- Adicionar `Empresa`, vínculos com usuários operacionais, obras e metas, perfil SUPERADMIN, índices e eventos de auditoria. Primeiro adicionar vínculos opcionais. Depois preencher a empresa com mapeamento validado, conferir contagens e relações e aplicar as restrições definitivas. Preservar IDs, senhas, datas, fotos, custos e valores.
- Em `server/app.js` e `server/projects.js`, derivar a empresa da sessão e aplicar o escopo às consultas, escritas, agregações, transações e validação do vendedor. O SUPERADMIN opera entre empresas por rotas explícitas e auditadas. Administradores gerem a operação e as metas da empresa. Vendedores acompanham as obras autorizadas e consultam seus indicadores e metas.
- Adaptar `src/login.tsx`, `src/app-types.ts`, `src/services/api.ts` e `src/App.tsx` preservando o login e as credenciais. Revisar `server/create-admin.js`. Desativar o cadastro público no mesmo corte em que o provisionamento exclusivo pelo SUPERADMIN entrar em vigor. Somente o SUPERADMIN cria empresas e usuários, altera credenciais e permissões e desativa contas.
- Fórmula, apuração por obra, agregações no esquema atual e apresentação podem ser desenvolvidas sem migração. Metas persistidas, vínculos, novo perfil e auditoria exigem migrações. A entrada da segunda empresa depende do isolamento validado no servidor.

### 5. Pequenas entregas e testes

| Entrega | Verificações antes de avançar |
|---|---|
| 1. Regra financeira por obra | Atualizar `server/project-finance.test.js` e `server/app.test.js`. Cobrir taxa, arredondamento, custos sem duplicação, perda, zero, ausência de bruto, parcelas e comissão. Testar POST, PUT e GET com lucro enviado pelo cliente, leitura de registro legado, conflito 409 e preservação de fotos. Conferir cadastro e detalhe no React. |
| 2. Indicadores e painel inicial | Conferir todas as somas, arredondamento por obra, casos sem vendedor e sem bruto, perda, edição e exclusão lógica. Validar a restrição de resultados do vendedor. |
| 3. Metas e histórico | Após as decisões de produto, testar CRUD conforme permissões, unicidade sob concorrência, virada do mês, ausência de meta e progresso acima de 100%. Ensaiar migração em banco descartável. |
| 4. Visão individual e gráficos | Conferir com a API, testar valores negativos, dados ausentes, nomes longos, telas estreitas e acessibilidade. |
| 5. Multiempresa e SUPERADMIN | Ensaiar migração em cópia de teste. Testar duas empresas em leitura, escrita, atribuição e agregação, além de login legado, conta desativada, bloqueio da administração de usuários e auditoria. |

**Menor implementação segura:** executar somente a entrega 1. Corrigir a função compartilhada e suas duas telas, derivar o lucro na API, preservar a ausência do bruto e atualizar os testes. Essa entrega dispensa migração e atualização de registros em lote. Aguardar autorização para programar.

## Parte 4 — Relatório de execução da Entrega 1

### Auditoria, planejamento e execução

A auditoria de 17 de novembro de 2026 documentou o cadastro de obras, o login, as permissões, o banco, os cálculos e as lacunas do sistema. Naquele momento, 11 testes passaram. O plano de evolução dividiu o trabalho em entregas para validar primeiro o cálculo por obra. A implementação autorizada cobriu a Entrega 1, com validação automatizada concluída em 20 de novembro de 2026.

### Mudanças no código

| Arquivos | Trabalho realizado |
|---|---|
| `src/project-finance.js` e `src/project-finance.d.ts` | Regra compartilhada de 4% sobre o bruto, cálculo em centavos inteiros e exposição de material, mão de obra, custos adicionais, custos operacionais, despesas totais e lucro. O parcelamento continua concentrando a sobra de centavos na última parcela. |
| `src/nova-obra.tsx` e `src/obras.tsx` | Resumo em reais na etapa financeira, na revisão final e no detalhe da obra. O formulário mantém cinco etapas. Os custos conhecidos permanecem visíveis quando o bruto está em branco. |
| `src/project-model.ts`, `src/project-validation.ts` e `src/services/projects.ts` | Bruto anulável no contrato. O campo em branco chega à API como `null`. O frontend omite o lucro manual da escrita. |
| `server/projects.js` e `server/app.js` | A API deriva o resultado a partir dos valores da obra em POST, PUT e GET. Os campos de lucro manual enviados por clientes legados são descartados. Permissões e HTTP 409 por conflito de versão continuam vigentes. |
| `server/project-finance.test.js` e `server/app.test.js` | Casos de arredondamento, despesas sem duplicação, prejuízo, bruto ausente, zero explícito, parcelas, comissão, leitura de legado, atualização de custos e bruto, fotos e autorização. |

### Regras e resultados

- **Contour** = 4% do bruto, com arredondamento ao centavo por obra.
- **Custos operacionais** = materiais + mão de obra + custos adicionais. Cada custo entra uma vez.
- **Despesas totais** = custos operacionais + Contour.
- **Lucro** = bruto − despesas totais. Prejuízo mantém o sinal negativo.
- **Bruto em branco** permite salvar e apurar custos operacionais. Bruto, Contour, despesas totais e lucro ficam indisponíveis. Se a API receber zero explícito, a taxa será zero e o lucro refletirá os custos. O formulário exige valor positivo quando preenchido.
- **Prévia de comissão** mantém 35% para obra captada e 10% para repassada, aplicados sobre o lucro calculado. A mudança da taxa pode alterar o valor da prévia em reais.

| Item | Exemplo oficial |
|---|---:|
| Valor bruto | R$ 20.000,00 |
| Materiais | R$ 4.000,00 |
| Mão de obra | R$ 6.000,00 |
| Custos adicionais | R$ 500,00 |
| Custos operacionais | R$ 10.500,00 |
| Taxa Contour | R$ 800,00 |
| Despesas totais | R$ 11.300,00 |
| **Lucro** | **R$ 8.700,00** |

O segundo exemplo automatizado confirmou **prejuízo de R$ 1.200,00**, com bruto de R$ 5.000,00, custos operacionais de R$ 6.000,00 e taxa de R$ 200,00.

### Validação executada

| Comando ou verificação | Resultado |
|---|---|
| `npm.cmd test` | 12 testes aprovados e 0 reprovados. Os testes da API usaram banco simulado. |
| `npx.cmd --no-install tsc -b --pretty false` | Verificação TypeScript aprovada. |
| `npm.cmd run build` | Build de produção aprovado. |
| `git diff --check` e inspeção do workspace | Diff sem erros de whitespace e arquivos do Prisma sem mudanças. |
| Busca em `src` e `server` | Nenhuma referência ativa à taxa Contour antiga. |

O PowerShell bloqueou os atalhos npm e npx em formato `.ps1`. Os executáveis `.cmd` permitiram concluir a validação. A navegação manual no navegador e o uso da coluna legada em relatórios externos ficaram sem verificação.

### Banco de dados e trabalho pendente

O MySQL real foi preservado. Não houve migração, exclusão de registros, mudança de usuários ou senhas, nem atualização em lote. A coluna `lucroLiquido` foi mantida com os valores legados. A API usa o cálculo sob demanda como resultado oficial. O código permaneceu no workspace, sem commit ou push.

A **Entrega 2** aguarda revisão e autorização. Ela prevê indicadores com dados reais por obra, vendedor e operação, incluindo obras sem bruto, sem vendedor e com prejuízo. Metas, dashboards, gráficos comparativos, PWA e isolamento multiempresa ficam para etapas futuras. A apuração de metas depende da definição da métrica principal e da data de referência da obra.
