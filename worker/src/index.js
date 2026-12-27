const allowedOrigins = new Set([
  'https://yetvu.com',
  'https://www.yetvu.com',
  'https://italiano-flashcards-dw7.pages.dev'
]);
const corsFor = origin => ({
  'Access-Control-Allow-Origin': allowedOrigins.has(origin) ? origin : 'https://yetvu.com',
  'Access-Control-Allow-Credentials': 'true',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Vary': 'Origin'
});
const json = (body, status = 200, origin = '') => new Response(JSON.stringify(body), { status, headers: { ...corsFor(origin), 'Content-Type': 'application/json; charset=utf-8' } });
const normalize = s => String(s || '').trim().normalize('NFC').toLocaleLowerCase();
const valid = w => w && typeof w.id === 'string' && typeof w.it === 'string' && typeof w.es === 'string' && typeof w.categoria === 'string';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    if (request.method === 'OPTIONS') return new Response(null, { headers: corsFor(origin) });
    if (url.pathname === '/auth') {
      const target = url.searchParams.get('redirect_url');
      if (target === 'https://yetvu.com/' || target === 'https://www.yetvu.com/') return Response.redirect(target, 302);
      return new Response('Invalid redirect', { status: 400 });
    }
    const user = request.headers.get('Cf-Access-Authenticated-User-Email');
    if (url.pathname === '/api/progreso') {
      if (!user) return json({ error: 'Access authentication required' }, 401, origin);
      if (request.method === 'GET') {
        const result = await env.DB.prepare('SELECT palabra_id, level, due, learned FROM progreso WHERE usuario = ?').bind(user).all();
        return json({ progreso: Object.fromEntries((result.results || []).map(r => [r.palabra_id, { level: r.level, due: r.due, learned: !!r.learned }])) }, 200, origin);
      }
      const p = await request.json().catch(() => null);
      if (!p || typeof p.id !== 'string') return json({ error: 'Datos incompletos' }, 400, origin);
      await env.DB.prepare('INSERT INTO progreso (usuario, palabra_id, level, due, learned) VALUES (?, ?, ?, ?, ?) ON CONFLICT(usuario, palabra_id) DO UPDATE SET level=excluded.level, due=excluded.due, learned=excluded.learned').bind(user, p.id, Number(p.level) || 0, Number(p.due) || 0, p.learned ? 1 : 0).run();
      return json({ ok: true }, 200, origin);
    }
    if (url.pathname === '/api/frases') {
      if (!user) return json({ error: 'Access authentication required' }, 401, origin);
      if (request.method === 'GET') {
        const result = await env.DB.prepare('SELECT id, italiano, espanol, desglose, aprendido_en FROM frases WHERE usuario = ? ORDER BY aprendido_en DESC').bind(user).all();
        return json({ frases: (result.results || []).map(row => ({ ...row, desglose: JSON.parse(row.desglose) })) }, 200, origin);
      }
      if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405, origin);
      const phrase = await request.json().catch(() => null);
      if (!phrase || typeof phrase.italiano !== 'string' || typeof phrase.espanol !== 'string' || !Array.isArray(phrase.desglose) || !phrase.italiano.trim() || !phrase.espanol.trim()) return json({ error: 'Datos incompletos' }, 400, origin);
      const id = typeof phrase.id === 'string' && phrase.id ? phrase.id : crypto.randomUUID();
      await env.DB.prepare('INSERT INTO frases (id, usuario, italiano, espanol, desglose) VALUES (?, ?, ?, ?, ?) ON CONFLICT(usuario, italiano) DO UPDATE SET espanol=excluded.espanol, desglose=excluded.desglose, aprendido_en=unixepoch()').bind(id, user, phrase.italiano.trim(), phrase.espanol.trim(), JSON.stringify(phrase.desglose)).run();
      return json({ ok: true, id }, 201, origin);
    }
    if (url.pathname !== '/api/vocabulario') return json({ error: 'Not found' }, 404, origin);
    if (request.method === 'GET') {
      const result = await env.DB.prepare('SELECT data FROM palabras ORDER BY orden, id').all();
      const rows = result.results || [];
      return json({ vocabulario: rows.map(row => JSON.parse(row.data)) }, 200, origin);
    }
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405, origin);
    const word = await request.json().catch(() => null);
    if (!valid(word) || !word.it.trim() || !word.es.trim() || !word.categoria.trim()) return json({ error: 'Datos incompletos' }, 400, origin);
    const existing = await env.DB.prepare('SELECT data FROM palabras').all();
    if (existing.results.some(row => { const w = JSON.parse(row.data); return normalize(w.it) === normalize(word.it) && normalize(w.es) === normalize(word.es) && w.categoria === word.categoria && normalize(w.subcategoria) === normalize(word.subcategoria); })) return json({ error: 'Esta palabra ya existe en esa categoría.' }, 409, origin);
    await env.DB.prepare('INSERT INTO palabras (id, data, orden) VALUES (?, ?, COALESCE((SELECT MAX(orden)+1 FROM palabras), 1))').bind(word.id, JSON.stringify(word)).run();
    const result = await env.DB.prepare('SELECT data FROM palabras ORDER BY orden, id').all();
    const rows = result.results || [];
    return json({ vocabulario: rows.map(row => JSON.parse(row.data)) }, 201, origin);
  }
};
