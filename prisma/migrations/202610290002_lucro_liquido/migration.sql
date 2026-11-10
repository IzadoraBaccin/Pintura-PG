-- Campo informado no cadastro; NULL preserva a ausência do valor nas obras antigas.
ALTER TABLE `Obra` ADD COLUMN `lucroLiquido` DECIMAL(14,2) NULL;
