import fs from 'node:fs';
const words = JSON.parse(fs.readFileSync(new URL('../vocabulario.json', import.meta.url)));
const sql = words.map((w, i) => {
  const q = v => `'${String(v).replaceAll("'", "''")}'`;
  return `INSERT OR IGNORE INTO palabras (id, data, orden) VALUES (${q(w.id)}, ${q(JSON.stringify(w))}, ${i + 1});`;
}).join('\n');
fs.writeFileSync(new URL('./seed.sql', import.meta.url), sql + '\n');
console.log(`Generadas ${words.length} filas en worker/seed.sql`);
