import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
const target = new URL('../reference/SUNKEEPER-Borrowed-Sun.mp4', import.meta.url)
const digest = '0f111b068d286267acd34ef3b2551947d87d6b8274d4cafa29ee4f2dc502f777'
const exists = existsSync(target)
const film = exists ? readFileSync(target) : Buffer.concat(['00','01','02'].map(part =>
  readFileSync(new URL('./archive/SUNKEEPER-Borrowed-Sun.mp4.'+part, target))))
if (createHash('sha256').update(film).digest('hex') !== digest) throw Error('Film checksum mismatch. Check the archive and existing output file.')
if (!exists) writeFileSync(target, film, {flag:'wx'})
console.log('Verified', target.pathname)
