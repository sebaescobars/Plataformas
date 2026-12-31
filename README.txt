Portal de devoluciones StarClutch - Netlify con historial compartido

Contenido:
  public/index.html                  el portal
  netlify/functions/data.mjs         guarda y lee el historial (Netlify Blobs, ya incluido en Netlify)
  netlify.toml, package.json

No necesitas crear ninguna base de datos aparte.

Publicar (necesita Node.js). En una terminal dentro de esta carpeta:
  1. npm install
  2. npx netlify-cli login            (inicia sesion en Netlify)
  3. npx netlify-cli deploy --prod    (la primera vez elige "Create & configure a new project")

Importante: arrastrar y soltar la carpeta en el sitio de Netlify NO sirve, porque ese
metodo no publica funciones y el historial compartido no funcionaria.
Tambien puedes subir esta carpeta a GitHub y conectarla en Netlify (Add new site > Import).

Dominio propio (SCCRM.cl): sitio > Domain management > Add a domain, y sigue los datos de DNS.

Nota: no tiene clave. Cualquiera con el link puede ver, agregar y borrar solicitudes.
