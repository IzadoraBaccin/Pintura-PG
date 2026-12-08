-- AlterTable
ALTER TABLE `Usuario` ADD COLUMN `empresaId` VARCHAR(191) NULL,
    ADD COLUMN `sessionVersion` INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN `temporaryUntil` DATETIME(3) NULL,
    MODIFY `perfil` ENUM('ADMINISTRADOR', 'VENDEDOR', 'SUPERADMIN') NOT NULL DEFAULT 'VENDEDOR';

-- AlterTable
ALTER TABLE `Obra` ADD COLUMN `empresaId` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `Empresa` (
    `id` VARCHAR(191) NOT NULL,
    `nome` VARCHAR(191) NOT NULL,
    `nomeExibicao` VARCHAR(191) NOT NULL,
    `identificacao` VARCHAR(191) NULL,
    `ativa` BOOLEAN NOT NULL DEFAULT true,
    `limiteAdmin` INTEGER NOT NULL DEFAULT 2,
    `logo` MEDIUMTEXT NULL,
    `corPrincipal` CHAR(7) NULL,
    `corSecundaria` CHAR(7) NULL,
    `createdDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedDate` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Auditoria` (
    `id` VARCHAR(191) NOT NULL,
    `atorId` VARCHAR(191) NOT NULL,
    `empresaId` VARCHAR(191) NULL,
    `acao` VARCHAR(80) NOT NULL,
    `recursoId` VARCHAR(191) NOT NULL,
    `detalhes` JSON NOT NULL,
    `createdDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Auditoria_empresaId_createdDate_idx`(`empresaId`, `createdDate`),
    INDEX `Auditoria_recursoId_createdDate_idx`(`recursoId`, `createdDate`),
    INDEX `Auditoria_createdDate_idx`(`createdDate`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `Usuario_empresaId_perfil_deleteUserDate_idx` ON `Usuario`(`empresaId`, `perfil`, `deleteUserDate`);

-- CreateIndex
CREATE INDEX `Obra_empresaId_deleteObraDate_vendedorId_idx` ON `Obra`(`empresaId`, `deleteObraDate`, `vendedorId`);

-- AddForeignKey
ALTER TABLE `Usuario` ADD CONSTRAINT `Usuario_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Obra` ADD CONSTRAINT `Obra_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Auditoria` ADD CONSTRAINT `Auditoria_atorId_fkey` FOREIGN KEY (`atorId`) REFERENCES `Usuario`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Auditoria` ADD CONSTRAINT `Auditoria_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- A proprietária tem uma única conta, inclusive se estiver desativada.
CREATE UNIQUE INDEX `Usuario_superadmin_unico`
ON `Usuario` ((CASE WHEN `perfil` = 'SUPERADMIN' THEN 1 ELSE NULL END));

ALTER TABLE `Empresa` ADD CONSTRAINT `Empresa_limite_admin` CHECK (`limiteAdmin` IN (1, 2));
DROP INDEX `Usuario_administrador_unico` ON `Usuario`;
