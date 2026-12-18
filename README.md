# Aves de Chile

Plataforma web estática que consume la API pública `https://aves.ninjas.cl/api/birds`.

## Cómo abrirla
1. Descomprime la carpeta.
2. Haz doble clic en `index.html` (se abre en tu navegador). No necesita servidor ni instalación.

Si el navegador bloquea la llamada a la API al abrir el archivo directamente (CORS), la plataforma usa automáticamente la copia local en `data/birds-fallback.js`. Para forzar el modo "en vivo" puedes levantar un servidor simple dentro de la carpeta:

```bash
python3 -m http.server 8080
# luego abre http://localhost:8080
```

## Qué muestra
- Resumen: total de especies, géneros, grupos y grupo más numeroso.
- Catálogo en cuadrícula o tabla con foto y nombres en español, inglés y latín.
- Búsqueda (sin importar tildes), filtro por grupo y orden.
- Ficha de cada ave con foto grande y, si la API la entrega, datos ampliados (hábitat, mapa, conservación, etc.).

## Archivos
- `index.html` — estructura
- `styles.css` — estilos
- `app.js` — consumo de la API, filtros y ficha
- `data/birds-fallback.js` — copia local del listado (216 aves)
