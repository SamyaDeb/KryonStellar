import type { Ctx } from './brush'

// Bake the texture once so the grain stays still as the colored light moves.
let grain: CanvasPattern | null = null
function createGrain(c: Ctx) {
  const tile = document.createElement('canvas')
  const size = 512
  tile.width = tile.height = size
  const ctx = tile.getContext('2d')!
  const pixels = ctx.createImageData(size, size)
  let seed = 7129
  const sample = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const base = sample() * 80
      for (const offset of [0, 1, size, size + 1]) {
        const i = (y * size + x + offset) * 4
        const value = base + sample() * 175
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value
        pixels.data[i + 3] = 255
      }
    }
  }
  ctx.putImageData(pixels, 0, 0)
  return c.createPattern(tile, 'repeat')!
}

// The current clip limits the effect to the illuminated surface. Keep each
// grain sample on a physical pixel, even during the camera zoom.
export function addGrain(c: Ctx, strength: number, x = 0, y = 0) {
  if (strength <= 0) return
  grain ??= createGrain(c)
  const left = Math.round(x)
  const top = Math.round(y)
  c.save()
  c.setTransform(1, 0, 0, 1, left, top)
  c.globalCompositeOperation = 'overlay'
  c.globalAlpha = strength
  c.fillStyle = grain
  c.fillRect(-left, -top, c.canvas.width, c.canvas.height)
  c.restore()
}
