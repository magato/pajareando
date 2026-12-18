# Aves de Chile

Plataforma web estática que consume la API pública `https://aves.ninjas.cl/api/birds`, empaquetada también como **app Android** con [Capacitor](https://capacitorjs.com).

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


## App Android

La app usa los mismos archivos de la web. `npm run build:web` los copia a `www/` (carpeta generada, no se sube), y Capacitor los empaqueta dentro del proyecto `android/`.

### Descargar el APK
Cada push a `main` ejecuta la Action **App Android**. El APK de prueba queda en la pestaña *Actions* → última ejecución → *Artifacts* → `aves-de-chile-debug-apk`.
Si subes un tag `v*` (por ejemplo `git tag v1.0.0 && git push --tags`), el APK también se adjunta a un *Release*.

### Compilar en tu computador
Requisitos: Node 22+, JDK 21 y Android Studio (SDK 36).

```bash
npm install
npm run sync      # copia la web a la app
npm run open      # abre android/ en Android Studio (Run ▶ para probar)
npm run apk       # o compila el APK de prueba por consola
```
El APK queda en `android/app/build/outputs/apk/debug/`.

Después de cambiar `index.html`, `app.js` o `styles.css`, vuelve a ejecutar `npm run sync`.

### Íconos y pantalla de inicio
Los originales están en `assets/` (`icon-only.png`, `icon-foreground.png`, `icon-background.png`, `splash.png`, `splash-dark.png`). Si los cambias, regenera con `npm run icons`.

### Versión firmada (Play Store)
1. Crea una llave una sola vez (guárdala fuera del repo):
   `keytool -genkey -v -keystore aves.jks -keyalg RSA -keysize 2048 -validity 10000 -alias aves`
2. En GitHub → *Settings* → *Secrets and variables* → *Actions*, agrega:
   - `ANDROID_KEYSTORE_BASE64`: el archivo `aves.jks` en base64
   - `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (`aves`), `ANDROID_KEY_PASSWORD`
3. La Action generará además el APK y el `.aab` firmados (artifact `aves-de-chile-release`).

Para firmar en local, crea `android/keystore.properties` (ignorado por git):
```
storeFile=C:/ruta/a/aves.jks
storePassword=...
keyAlias=aves
keyPassword=...
```

## Estructura
- `index.html`, `app.js`, `styles.css`, `data/` — la web (GitHub Pages y app)
- `android/` — proyecto Android Studio generado por Capacitor
- `capacitor.config.json` — nombre, id (`cl.magato.pajareando`) y plugins de la app
- `assets/` — ícono y pantalla de inicio
- `scripts/build-web.mjs` — copia la web a `www/`
- `.github/workflows/android.yml` — compila el APK en GitHub Actions
