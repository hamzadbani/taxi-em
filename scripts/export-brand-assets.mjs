/**
 * Rasterise public/brand/*.svg to print-ready PNG (requires network for embedded WOFF).
 * Usage: node scripts/export-brand-assets.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const brandDir = path.join(__dirname, '..', 'public', 'brand')

const files = fs.readdirSync(brandDir).filter((f) => f.endsWith('.svg'))

for (const name of files) {
  const input = path.join(brandDir, name)
  const base = name.replace(/\.svg$/i, '')
  const out = path.join(brandDir, `${base}.png`)
  const buf = fs.readFileSync(input)

  const isStamp = name.startsWith('stamp-')
  const width = isStamp ? 2400 : 3600

  try {
    const pipeline = sharp(buf, { density: 300 })
    if (isStamp) {
      await pipeline.resize(width, width, { fit: 'contain' }).png({ compressionLevel: 9 }).toFile(out)
    } else {
      await pipeline.resize(width, null, { fit: 'inside' }).png({ compressionLevel: 9 }).toFile(out)
    }
    console.log('OK', path.relative(path.join(__dirname, '..'), out))
  } catch (e) {
    console.warn('Skip PNG:', name, e.message)
  }
}
