import { readFile } from 'fs/promises'
import path from 'path'
import sharp from 'sharp'

// ASTAR icon set generated from the bundled logo (public/favicon.svg) so
// every icon surface — /favicon.ico, apple-touch, PWA manifest sizes —
// shows the ASTAR mark, never a default framework/host icon. Generated
// at runtime because binary assets are not committed through our
// snapshot publishing flow.
let svgCache: Buffer | null = null

async function logoSvg(): Promise<Buffer> {
  if (!svgCache) {
    svgCache = await readFile(path.join(process.cwd(), 'public', 'favicon.svg'))
  }
  return svgCache
}

export async function iconPng(size: number): Promise<Response> {
  const png = await sharp(await logoSvg()).resize(size, size).png().toBuffer()
  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400, immutable',
    },
  })
}

export async function iconIco(): Promise<Response> {
  const svg = await logoSvg()
  const sizes = [16, 32, 48]
  const imgs: Buffer[] = []
  for (const s of sizes) {
    imgs.push(await sharp(svg).resize(s, s).png().toBuffer())
  }
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(sizes.length, 4)
  let offset = 6 + 16 * sizes.length
  const entries = sizes.map((s, i) => {
    const e = Buffer.alloc(16)
    e[0] = s
    e[1] = s
    e.writeUInt16LE(1, 4)
    e.writeUInt16LE(32, 6)
    e.writeUInt32LE(imgs[i].length, 8)
    e.writeUInt32LE(offset, 12)
    offset += imgs[i].length
    return e
  })
  const ico = Buffer.concat([header, ...entries, ...imgs])
  return new Response(new Uint8Array(ico), {
    headers: {
      'Content-Type': 'image/x-icon',
      'Cache-Control': 'public, max-age=86400, immutable',
    },
  })
}
