-- Execute este arquivo na conexão local do MySQL Workbench.
CREATE DATABASE IF NOT EXISTS pg_pinturas
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE pg_pinturas;
SELECT DATABASE() AS banco_selecionado;
SHOW CREATE DATABASE pg_pinturas;
