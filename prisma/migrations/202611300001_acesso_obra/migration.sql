CREATE TABLE `AcessoObra` (
    `usuarioId` VARCHAR(191) NOT NULL,
    `obraId` VARCHAR(191) NOT NULL,
    `acessadaEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (`usuarioId`, `obraId`),
    INDEX `AcessoObra_usuarioId_acessadaEm_idx` (`usuarioId`, `acessadaEm`),
    INDEX `AcessoObra_obraId_idx` (`obraId`),
    CONSTRAINT `AcessoObra_usuarioId_fkey` FOREIGN KEY (`usuarioId`) REFERENCES `Usuario` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `AcessoObra_obraId_fkey` FOREIGN KEY (`obraId`) REFERENCES `Obra` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
