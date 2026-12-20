# Parole
Flashcards de italiano y español. Sitio estático para GitHub Pages.
El archivo `index.html` carga `vocabulario.json` desde el mismo directorio al abrir la página.
Cada entrada tiene un ID estable y único, texto italiano (`it`), traducción española (`es`), `categoria` y `ejemplo` en italiano. Añadir entradas al JSON no requiere modificar el HTML. Mantener los IDs existentes.
El progreso se guarda mediante localStorage en cada dispositivo. La pronunciación utiliza las voces instaladas en el navegador; necesita soporte de síntesis de voz.
Publicación: Settings → Pages → Deploy from a branch → main → / (root).
