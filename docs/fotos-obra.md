# Fotos no cadastro de obra

Na etapa Informa??es, o usu?rio pode adicionar arquivos ou usar a c?mera do celular em navegadores com suporte a capture. S?o permitidas at? 5 fotos JPG, PNG ou WebP de at? 20 MB na entrada. O navegador redimensiona para at? 1600 px e converte para JPEG; cada imagem final tem limite de 1.400.000 caracteres. As fotos s?o opcionais, podem ser removidas antes de salvar e aparecem nos detalhes da obra.

As imagens s?o armazenadas no campo JSON Obra.fotos, com o mesmo controle de acesso das obras. A API limita a requisi??o a 8 MB e valida quantidade, tamanho, formato e assinatura JPEG. Atualiza??es que omitem photos preservam as imagens existentes.

Antes de iniciar a API com esta vers?o, execute `npm run db:deploy` e `npm run db:generate`. A migra??o 202611010001_fotos_obra adiciona uma coluna opcional, preservando as obras anteriores.
