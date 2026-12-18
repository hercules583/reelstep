// GIF89a with local adaptive palettes, LZW and changed rectangles.
// Each scene reuses its palette as the pointer moves to avoid color flicker.
const bin = (r, g, b) => (r >> 3) * 1024 + (g >> 3) * 32 + (b >> 3)

export function palette(rgba) {
  const counts = new Uint32Array(32768)
  const sums = new Uint32Array(32768 * 3)
  const used = []
  for (let i = 0; i < rgba.length; i += 4) {
    const key = bin(rgba[i], rgba[i+1], rgba[i+2])
    if (!counts[key]++) used.push(key)
    for (let k=0; k<3; k++) sums[3*key+k] += rgba[i+k]
  }
  const channel = (key, shift) => (key >> shift) & 31
  function box(keys) {
    let axis = 0, range = 0, weight = 0
    for (const key of keys) weight += Math.sqrt(counts[key])
    for (const shift of [5,10,0]) {
      let min = 31, max = 0
      for (const key of keys) {
        const c = channel(key, shift)
        min = Math.min(min, c)
        max = Math.max(max, c)
      }
      if (max-min > range) { range = max-min; axis = shift }
    }
    return {keys, weight, axis, score: range * Math.sqrt(weight)}
  }
  const boxes = [box(used)]
  while (boxes.length < 256) {
    let index = 0
    for (let i=1; i<boxes.length; i++) if (boxes[i].score > boxes[index].score) index=i
    const {keys, axis, weight, score} = boxes[index]
    if (!score) break
    keys.sort((a,b) => channel(a,axis)-channel(b,axis))
    let i = 0, sum = 0
    while (i < keys.length-1 && sum < weight/2) sum += Math.sqrt(counts[keys[i++]])
    boxes[index] = box(keys.slice(0,i))
    boxes.push(box(keys.slice(i)))
  }
  const rgb = new Uint8Array(768)
  const map = new Int16Array(32768).fill(-1)
  boxes.forEach(({keys}, i) => {
    let size = 0
    for (const key of keys) { map[key] = i; size += counts[key] }
    for (let k=0; k<3; k++) {
      let sum = 0
      for (const key of keys) sum += sums[key*3+k]
      rgb[3*i+k] = Math.round(sum / size)
    }
  })
  function lookup(r,g,b) {
    const key = bin(r,g,b)
    if (map[key] !== -1) return map[key]
    let best = Infinity
    for (let i=0; i<boxes.length; i++) {
      const diff = (r-rgb[i*3])**2 + (g-rgb[i*3+1])**2 + (b-rgb[i*3+2])**2
      if (diff < best) { best = diff; map[key] = i }
    }
    return map[key]
  }
  return {rgb, lookup}
}

export function lzw(pixels) {
  const bytes = [], codes = new Map()
  let bits = 9, n = 0, pool = 0, next = 258
  const emit = code => {
    pool |= code << n
    n += bits
    while (n >= 8) { bytes.push(pool & 255); pool >>>= 8; n -= 8 }
  }
  emit(256)
  let head = pixels[0]
  for (let i=1; i<pixels.length; i++) {
    const word = (head << 8) | pixels[i]
    if (codes.has(word)) { head = codes.get(word); continue }
    emit(head)
    // Decoder adds the previous entry after it sees this code.
    if (next === 1 << bits && bits < 12) bits++
    if (next === 4096) {
      emit(256)
      codes.clear()
      next = 258
      bits = 9
    } else codes.set(word, next++)
    head = pixels[i]
  }
  emit(head)
  if (next === 1 << bits && bits < 12) bits++
  emit(257)
  if (n) bytes.push(pool & 255)
  return bytes
}

export class Gif {
  constructor(width, height) {
    this.width = width
    this.height = height
    this.parts = ['GIF89a', new Uint8Array([
      width & 255, width >> 8, height & 255, height >> 8, 0x70, 0, 0, 33, 255, 11
    ]), 'NETSCAPE2.0', new Uint8Array([3,1,0,0,0])]
  }
  add(rgba, delay, newScene = false) {
    const w = this.width, h = this.height
    if (rgba.length !== w*h*4) throw Error('Unexpected frame size')
    if (newScene || !this.pal) { this.pal = palette(rgba); this.prev = null }
    const {rgb,lookup} = this.pal
    const frame = new Uint8Array(w*h)
    let x0 = w, y0 = h, x1 = -1, y1 = -1
    for (let y=0, j=0; y<h; y++) {
      for (let x=0; x<w; x++, j++) {
        const i = j * 4
        frame[j] = lookup(rgba[i],rgba[i+1],rgba[i+2])
        if (!this.prev || frame[j] !== this.prev[j]) {
          x0 = Math.min(x,x0); y0 = Math.min(y,y0)
          x1 = Math.max(x,x1); y1 = Math.max(y,y1)
        }
      }
    }
    this.prev = frame
    if (x1 < 0) x0 = y0 = x1 = y1 = 0
    const dw = x1-x0+1, dh = y1-y0+1
    const pixels = new Uint8Array(dw*dh)
    for (let y=y0; y<=y1; y++) pixels.set(frame.subarray(y*w+x0,y*w+x1+1), (y-y0)*dw)
    const data = lzw(pixels)
    const header = [33,249,4,4,delay & 255,delay>>8,0,0,44]
    for (const v of [x0,y0,dw,dh]) header.push(v & 255,v>>8)
    const blocks = [8]
    for (let i=0; i<data.length; i+=255) {
      blocks.push(Math.min(255,data.length-i),...data.slice(i,i+255))
    }
    blocks.push(0)
    this.parts.push(new Uint8Array([...header,135]),rgb,new Uint8Array(blocks))
  }
  finish() {
    return new Blob([...this.parts,new Uint8Array([59])], {type:'image/gif'})
  }
}
