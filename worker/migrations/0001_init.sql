CREATE TABLE IF NOT EXISTS palabras (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  orden INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_palabras_orden ON palabras(orden, id);
