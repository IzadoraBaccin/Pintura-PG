-- Preserva as obras existentes: NULL significa valor ainda não informado.
ALTER TABLE `Obra`
  ADD COLUMN `valorObra` DECIMAL(14,2) NULL,
  ADD CONSTRAINT `Obra_valor_valido` CHECK (`valorObra` IS NULL OR `valorObra` >= 0);
