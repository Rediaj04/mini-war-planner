// Copia la app y las imagenes a dist/ (lo que se publica)
import fs from 'node:fs/promises';
import path from 'node:path';

await fs.mkdir('dist', { recursive: true });
await fs.mkdir('dist/img', { recursive: true });
for (const f of ['index.html', 'styles.css', 'app.js', 'data.js']) {
  await fs.copyFile(path.join('app', f), path.join('dist', f));
}
let n = 0;
try {
  for (const f of await fs.readdir('app/img')) {
    await fs.copyFile(path.join('app/img', f), path.join('dist/img', f));
    n++;
  }
} catch {}
console.log('dist actualizado ·', n, 'imagenes');
