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
