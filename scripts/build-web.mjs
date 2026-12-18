// Copia los archivos de la web (raíz del repo) a www/, que es lo que Capacitor empaqueta en la app.
import { rmSync, mkdirSync, cpSync } from 'node:fs';

const FILES = ['index.html', 'app.js', 'styles.css', 'data'];
rmSync('www', { recursive: true, force: true });
mkdirSync('www');
for (const f of FILES) cpSync(f, `www/${f}`, { recursive: true });
console.log('Web copiada a www/:', FILES.join(', '));
