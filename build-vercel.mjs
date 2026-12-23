import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'

// Serve the browser-only entry point and its assets without the server configuration.
const assets = 'src/main/resources/static/'
await mkdir('dist', { recursive: true })
const html = await readFile('index.html', 'utf8')
await writeFile('dist/index.html', html.replace('<base href="./' + assets + '">', ''))
for (const file of ['app.js', 'icons.js', 'style.css', 'font.woff2', 'scene.svg', 'font-license.txt', 'lucide-license.txt']) {
  await copyFile(assets + file, 'dist/' + file)
}
