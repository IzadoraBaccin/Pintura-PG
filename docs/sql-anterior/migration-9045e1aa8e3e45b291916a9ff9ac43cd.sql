-- CreateTable
CREATE TABLE `Usuario` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `senha` VARCHAR(255) NOT NULL,
    `photoUrl` TEXT NULL,
    `email` VARCHAR(191) NOT NULL,
    `perfil` ENUM('ADMINISTRADOR', 'VENDEDOR') NOT NULL,
    `createdDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedDate` DATETIME(3) NOT NULL,
    `deleteUserDate` DATETIME(3) NULL,

    UNIQUE INDEX `User_email_key`(`email`),--impede valores repetidos
    --como dois usuarios com o mesmo email
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Vendedor` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(191) NOT NULL,
    `meta` DECIMAL(14, 2) NOT NULL,
    `commissionRule` JSON NOT NULL,

    UNIQUE INDEX `Vendedor_userId_key`(`userId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Clientes` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `document` VARCHAR(191) NULL,
    `phone` VARCHAR(11) NOT NULL,
    `email` VARCHAR(191) NULL,
    `city` VARCHAR(191) NULL,
    `estado` VARCHAR(191) NULL,
    `vendedorId` VARCHAR(191) NULL,
    `createdDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `deleteUserDate` DATETIME(3) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Sale` (
    `id` VARCHAR(191) NOT NULL,
    `clienteId` VARCHAR(191) NOT NULL,
    `vendedorId` VARCHAR(191) NOT NULL,
    `type` ENUM('MATERIAL', 'MAO_DE_OBRA', 'MATERIAL_E_MAO_DE_OBRA', 'OUTRO') NOT NULL,
    `valorMaterial` DECIMAL(14, 2) NOT NULL DEFAULT 0,
    `valorMaoObra` DECIMAL(14, 2) NOT NULL DEFAULT 0,
    `otherValue` DECIMAL(14, 2) NOT NULL DEFAULT 0,
    `createdDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `deleteUserDate` DATETIME(3) NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProjectUpdate` (
    `id` VARCHAR(191) NOT NULL,
    `projectId` VARCHAR(191) NOT NULL,
    `progress` INTEGER NULL,
    `note` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Payment` (
    `id` VARCHAR(191) NOT NULL,
    `saleId` VARCHAR(191) NOT NULL,
    `value` DECIMAL(14, 2) NOT NULL,
    `dueDate` DATE NOT NULL,
    `paidAt` DATETIME(3) NULL,
    `receivedValue` DECIMAL(14, 2) NOT NULL DEFAULT 0,
    `installmentNumber` INTEGER NOT NULL,
    `status` ENUM('A_VENCER', 'PAGO', 'PARCIAL', 'VENCIDO') NOT NULL DEFAULT 'A_VENCER',

    UNIQUE INDEX `Payment_saleId_installmentNumber_key`(`saleId`, `installmentNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Expense` (
    `id` VARCHAR(191) NOT NULL,
    `projectId` VARCHAR(191) NULL,
    `category` ENUM('MATERIAL', 'MAO_DE_OBRA', 'FRETE', 'COMBUSTIVEL', 'ALIMENTACAO', 'HOSPEDAGEM', 'EQUIPAMENTOS', 'TERCEIROS', 'RETRABALHO', 'OUTROS') NOT NULL,
    `value` DECIMAL(14, 2) NOT NULL,
    `happenedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Commission` (
    `id` VARCHAR(191) NOT NULL,
    `saleId` VARCHAR(191) NOT NULL,
    `rate` DECIMAL(5, 4) NOT NULL,
    `expectedValue` DECIMAL(14, 2) NOT NULL,
    `releasedValue` DECIMAL(14, 2) NOT NULL DEFAULT 0,
    `paidValue` DECIMAL(14, 2) NOT NULL DEFAULT 0,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProjectAdditionalCost` (
    `id` VARCHAR(191) NOT NULL,
    `projectId` VARCHAR(191) NOT NULL,
    `description` VARCHAR(255) NOT NULL,
    `value` DECIMAL(14, 2) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `ProjectAdditionalCost_projectId_idx`(`projectId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ProjectPhoto` (
    `id` VARCHAR(191) NOT NULL,
    `projectId` VARCHAR(191) NOT NULL,
    `storageKey` VARCHAR(500) NOT NULL,
    `caption` VARCHAR(255) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ProjectPhoto_projectId_idx`(`projectId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Seller` ADD CONSTRAINT `Seller_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Customer` ADD CONSTRAINT `Customer_sellerId_fkey` FOREIGN KEY (`sellerId`) REFERENCES `Seller`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Opportunity` ADD CONSTRAINT `Opportunity_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Opportunity` ADD CONSTRAINT `Opportunity_sellerId_fkey` FOREIGN KEY (`sellerId`) REFERENCES `Seller`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Sale` ADD CONSTRAINT `Sale_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Sale` ADD CONSTRAINT `Sale_sellerId_fkey` FOREIGN KEY (`sellerId`) REFERENCES `Seller`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Sale` ADD CONSTRAINT `Sale_opportunityId_fkey` FOREIGN KEY (`opportunityId`) REFERENCES `Opportunity`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Project` ADD CONSTRAINT `Project_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `Customer`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Project` ADD CONSTRAINT `Project_sellerId_fkey` FOREIGN KEY (`sellerId`) REFERENCES `Seller`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Project` ADD CONSTRAINT `Project_saleId_fkey` FOREIGN KEY (`saleId`) REFERENCES `Sale`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProjectUpdate` ADD CONSTRAINT `ProjectUpdate_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `Project`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Payment` ADD CONSTRAINT `Payment_saleId_fkey` FOREIGN KEY (`saleId`) REFERENCES `Sale`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Expense` ADD CONSTRAINT `Expense_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `Project`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Commission` ADD CONSTRAINT `Commission_saleId_fkey` FOREIGN KEY (`saleId`) REFERENCES `Sale`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProjectAdditionalCost` ADD CONSTRAINT `ProjectAdditionalCost_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `Project`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProjectPhoto` ADD CONSTRAINT `ProjectPhoto_projectId_fkey` FOREIGN KEY (`projectId`) REFERENCES `Project`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;


-- Regras de negócio não representadas por CHECK no schema Prisma.
ALTER TABLE `Customer`
  ADD CONSTRAINT `Customer_name_nonempty` CHECK (CHAR_LENGTH(TRIM(`name`)) > 0),
  ADD CONSTRAINT `Customer_phone_digits` CHECK (CHAR_LENGTH(`phone`) IN (10, 11) AND `phone` NOT REGEXP '[^0-9]');

ALTER TABLE `Seller`
  ADD CONSTRAINT `Seller_target_nonnegative` CHECK (`target` >= 0);

ALTER TABLE `Project`
  ADD CONSTRAINT `Project_name_nonempty` CHECK (CHAR_LENGTH(TRIM(`name`)) > 0),
  ADD CONSTRAINT `Project_postal_code` CHECK (`postalCode` IS NULL OR (CHAR_LENGTH(`postalCode`) = 8 AND `postalCode` NOT REGEXP '[^0-9]')),
  ADD CONSTRAINT `Project_dates_order` CHECK (`startDate` IS NULL OR `forecastEnd` IS NULL OR `forecastEnd` >= `startDate`),
  ADD CONSTRAINT `Project_material_nonnegative` CHECK (`materialCost` >= 0),
  ADD CONSTRAINT `Project_labor_nonnegative` CHECK (`laborCost` >= 0),
  ADD CONSTRAINT `Project_installments_positive` CHECK (`installmentCount` >= 1),
  ADD CONSTRAINT `Project_progress_range` CHECK (`progress` BETWEEN 0 AND 100);

ALTER TABLE `ProjectAdditionalCost`
  ADD CONSTRAINT `ProjectAdditionalCost_description_nonempty` CHECK (CHAR_LENGTH(TRIM(`description`)) > 0),
  ADD CONSTRAINT `ProjectAdditionalCost_value_positive` CHECK (`value` > 0);

ALTER TABLE `Opportunity`
  ADD CONSTRAINT `Opportunity_value_nonnegative` CHECK (`estimatedValue` >= 0),
  ADD CONSTRAINT `Opportunity_probability_range` CHECK (`probability` BETWEEN 0 AND 100);

ALTER TABLE `Sale`
  ADD CONSTRAINT `Sale_values_nonnegative` CHECK (`materialValue` >= 0 AND `laborValue` >= 0 AND `otherValue` >= 0);

ALTER TABLE `Payment`
  ADD CONSTRAINT `Payment_number_positive` CHECK (`installmentNumber` >= 1),
  ADD CONSTRAINT `Payment_value_positive` CHECK (`value` > 0),
  ADD CONSTRAINT `Payment_received_range` CHECK (`receivedValue` >= 0 AND `receivedValue` <= `value`);

ALTER TABLE `ProjectUpdate`
  ADD CONSTRAINT `ProjectUpdate_progress_range` CHECK (`progress` IS NULL OR `progress` BETWEEN 0 AND 100);

ALTER TABLE `Expense`
  ADD CONSTRAINT `Expense_value_positive` CHECK (`value` > 0);

ALTER TABLE `Commission`
  ADD CONSTRAINT `Commission_rate_range` CHECK (`rate` BETWEEN 0 AND 1),
  ADD CONSTRAINT `Commission_values_order` CHECK (`expectedValue` >= 0 AND `releasedValue` >= 0 AND `paidValue` >= 0 AND `releasedValue` <= `expectedValue` AND `paidValue` <= `releasedValue`);

-- A agregação acontece ANTES de unir fotos/atualizações, evitando multiplicar custos.
CREATE VIEW `ProjectCostSummary` AS
SELECT p.`id` AS `projectId`,
       p.`materialCost`, p.`laborCost`,
       COALESCE(c.`additionalCostTotal`, 0.00) AS `additionalCostTotal`,
       p.`materialCost` + p.`laborCost` + COALESCE(c.`additionalCostTotal`, 0.00) AS `totalCost`
FROM `Project` p
LEFT JOIN (
  SELECT `projectId`, SUM(`value`) AS `additionalCostTotal`
  FROM `ProjectAdditionalCost`
  GROUP BY `projectId`
) c ON c.`projectId` = p.`id`
WHERE p.`deletedAt` IS NULL;