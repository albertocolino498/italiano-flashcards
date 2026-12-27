CREATE TABLE IF NOT EXISTS frases (
  id TEXT PRIMARY KEY,
  usuario TEXT NOT NULL,
  italiano TEXT NOT NULL,
  espanol TEXT NOT NULL,
  desglose TEXT NOT NULL,
  aprendido_en INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE(usuario, italiano)
);
