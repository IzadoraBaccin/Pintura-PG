-- CreateTable
CREATE TABLE `Usuario` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `senha` VARCHAR(255) NOT NULL,
    `photoUrl` TEXT NULL,
    `perfil` ENUM('ADMINISTRADOR', 'VENDEDOR') NOT NULL DEFAULT 'VENDEDOR',
    `createdDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedDate` DATETIME(3) NOT NULL,
    `deleteUserDate` DATETIME(3) NULL,

    UNIQUE INDEX `Usuario_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Obra` (
    `id` VARCHAR(191) NOT NULL,
    `usuarioId` VARCHAR(191) NOT NULL,
    `nomeCliente` VARCHAR(191) NOT NULL,
    `telefoneCliente` VARCHAR(11) NOT NULL,
    `nomeObra` VARCHAR(191) NOT NULL,
    `cep` VARCHAR(8) NULL,
    `cidade` VARCHAR(150) NULL,
    `rua` VARCHAR(200) NULL,
    `numeroImovel` VARCHAR(50) NULL,
    `bairro` VARCHAR(150) NULL,
    `dataInicio` DATE NULL,
    `previsaoTermino` DATE NULL,
    `custoMaterial` DECIMAL(14, 2) NOT NULL DEFAULT 0,
    `custoMaoObra` DECIMAL(14, 2) NOT NULL DEFAULT 0,
    `outrosCustos` JSON NOT NULL,
    `quantidadeParcelas` INTEGER NOT NULL DEFAULT 1,
    `dataVencimento` DATE NULL,
    `formaPagamento` ENUM('PIX', 'TRANSFERENCIA', 'BOLETO', 'CARTAO', 'DINHEIRO') NOT NULL DEFAULT 'PIX',
    `vendedorId` VARCHAR(191) NULL,
    `pintorResponsavel` VARCHAR(150) NULL,
    `observacoes` TEXT NULL,
    `tipoComissao` ENUM('CAPTADA', 'REPASSADA') NOT NULL DEFAULT 'CAPTADA',
    `createdDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedDate` DATETIME(3) NOT NULL,
    `deleteObraDate` DATETIME(3) NULL,

    INDEX `Obra_usuarioId_idx`(`usuarioId`),
    INDEX `Obra_vendedorId_idx`(`vendedorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Obra` ADD CONSTRAINT `Obra_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `Usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Obra` ADD CONSTRAINT `Obra_vendedorId_fkey` FOREIGN KEY (`vendedorId`) REFERENCES `Usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;


-- No máximo um administrador, incluindo contas desativadas.
-- Vendedores resultam em NULL e podem existir em qualquer quantidade.
CREATE UNIQUE INDEX `Usuario_administrador_unico`
ON `Usuario` ((CASE WHEN `perfil` = 'ADMINISTRADOR' THEN 1 ELSE NULL END));

ALTER TABLE `Usuario`
  ADD CONSTRAINT `Usuario_name_preenchido` CHECK (CHAR_LENGTH(TRIM(`name`)) > 0),
  ADD CONSTRAINT `Usuario_email_preenchido` CHECK (CHAR_LENGTH(TRIM(`email`)) > 0),
  ADD CONSTRAINT `Usuario_hash_preenchido` CHECK (CHAR_LENGTH(TRIM(`senha`)) > 0);

ALTER TABLE `Obra`
  ADD CONSTRAINT `Obra_cliente_preenchido` CHECK (CHAR_LENGTH(TRIM(`nomeCliente`)) > 0),
  ADD CONSTRAINT `Obra_nome_preenchido` CHECK (CHAR_LENGTH(TRIM(`nomeObra`)) > 0),
  ADD CONSTRAINT `Obra_telefone_valido` CHECK (CHAR_LENGTH(`telefoneCliente`) IN (10, 11) AND `telefoneCliente` NOT REGEXP '[^0-9]'),
  ADD CONSTRAINT `Obra_cep_valido` CHECK (`cep` IS NULL OR (CHAR_LENGTH(`cep`) = 8 AND `cep` NOT REGEXP '[^0-9]')),
  ADD CONSTRAINT `Obra_datas_validas` CHECK (`dataInicio` IS NULL OR `previsaoTermino` IS NULL OR `previsaoTermino` >= `dataInicio`),
  ADD CONSTRAINT `Obra_custos_validos` CHECK (`custoMaterial` >= 0 AND `custoMaoObra` >= 0),
  ADD CONSTRAINT `Obra_parcelas_validas` CHECK (`quantidadeParcelas` >= 1),
  ADD CONSTRAINT `Obra_outros_custos_lista` CHECK (JSON_TYPE(`outrosCustos`) = 'ARRAY');