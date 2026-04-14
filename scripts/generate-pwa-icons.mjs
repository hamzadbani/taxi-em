/**
 * Generate PWA maskable icons from src/assets/logo-cropped.png.
 * Usage: node scripts/generate-pwa-icons.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const src = path.join(root, 'src', 'assets', 'logo-cropped.png')
const outDir = path.join(root, 'public', 'icons')

if (!fs.existsSync(src)) {
  console.error('Missing source:', src)
  process.exit(1)
}

fs.mkdirSync(outDir, { recursive: true })
const input = sharp(src)

await input.clone().resize(192, 192, { fit: 'cover', position: 'centre' }).png().toFile(path.join(outDir, 'icon-192.png'))
await input.clone().resize(512, 512, { fit: 'cover', position: 'centre' }).png().toFile(path.join(outDir, 'icon-512.png'))
await input.clone().resize(180, 180, { fit: 'cover', position: 'centre' }).png().toFile(path.join(outDir, 'apple-touch-icon-180.png'))

console.log('Wrote:', path.join('public', 'icons', 'icon-192.png'))
console.log('Wrote:', path.join('public', 'icons', 'icon-512.png'))
console.log('Wrote:', path.join('public', 'icons', 'apple-touch-icon-180.png'))
