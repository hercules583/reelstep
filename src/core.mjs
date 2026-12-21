// Pure model, scene detection and safe serialization. No browser required.
export const LIMIT = 40
export const colors = ['#7452ed', '#1f8c77', '#db4d45', '#246adb', '#ce4379', '#242527']
export const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n))
export const between = (n, lo, hi) => Number.isFinite(n) && n >= lo && n <= hi
export const pad = n => String(n).padStart(2, '0')
export const clock = t => Math.floor(t / 60) + ':' + pad(Math.floor(t % 60)) + '.' + Math.floor((t % 1) * 10)
export const nextIndex = (scenes, index, dest = 'next') => {
  const target = scenes.findIndex(s => s.id === dest)
  return target < 0 ? (index + 1) % scenes.length : target
}
export function removeScene(project, at) {
  if (project.scenes.length === 1) return
  const [old] = project.scenes.splice(at, 1)
  for (const s of project.scenes) for (const pin of s.pins) {
    if (pin.to === old.id) pin.to = 'next'
  }
}
export function moveScene(scenes, from, to) {
  if (from === to || from < 0 || to < 0 || from >= scenes.length || to >= scenes.length) return
  scenes.splice(to, 0, ...scenes.splice(from, 1))
}

// Copy only fields we understand. A saved project contains flattened images, never markup.
export function parseProject(doc) {
  const check = ok => { if (!ok) throw new Error('Invalid Reelstep project') }
  const str = (s, len) => { check(typeof s === 'string' && s.length <= len); return s }
  check(doc?.format === 'reelstep/1' && colors.includes(doc.color))
  check(Array.isArray(doc.scenes) && between(doc.scenes.length, 1, LIMIT))
  const ids = new Set(doc.scenes.map(s => s.id))
  check(ids.size === doc.scenes.length)
  const scenes = doc.scenes.map(s => {
    check(typeof s.id === 'string' && /^[\w-]{1,60}$/.test(s.id) && s.id !== 'next')
    check(typeof s.image === 'string' && s.image.length < 10000000 &&
      /^data:image\/(png|jpeg);base64,[a-zA-Z0-9+/]+={0,2}$/.test(s.image))
    check(Array.isArray(s.pins) && s.pins.length <= 8)
    const pins = s.pins.map(p => {
      check(between(p.x, 0, 1) && between(p.y, 0, 1))
      check(p.to === 'next' || (ids.has(p.to) && p.to !== s.id))
      return { x: p.x, y: p.y, to: p.to, label: str(p.label, 72) }
    })
    return {id: s.id, title: str(s.title, 80), note: str(s.note, 240), image: s.image, pins, masks: []}
  })
  return {format: doc.format, title: str(doc.title, 80), scenes, color: doc.color}
}

export const safeJSON = obj => JSON.stringify(obj).replace(/[<>&\u2028\u2029]/g,
  ch => '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0'))

export function fit(w, h, maxW, maxH, upscale = true) {
  const factor = Math.min(maxW / w, maxH / h, upscale ? Infinity : 1)
  return [Math.max(1, Math.round(w * factor)), Math.max(1, Math.round(h * factor))]
}

export function rect(a, b) {
  return {x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x-a.x), h: Math.abs(b.y-a.y)}
}

// Use a coarse RGB thumbnail. A changed pixel must clear a noise floor, so
// codec shimmer or a blinking cursor doesn't become a new scene on its own.
function changed(a,b,i) {
  return Math.abs(a[i]-b[i]) + Math.abs(a[i+1]-b[i+1]) + Math.abs(a[i+2]-b[i+2]) >= 60
}
export function compare(a, b, width) {
  let count = 0, sx = 0, sy = 0
  for (let i = 0; i < a.length; i += 4) {
    if (!changed(a,b,i)) continue
    count++
    sx += (i / 4) % width + 0.5
    sy += Math.floor(i / 4 / width) + 0.5
  }
  return {ratio: count * 4 / a.length, x: count ? sx / count / width : .5,
    y: count ? sy / count / (a.length / 4 / width) : .5}
}

const BALANCED = .026, DETAIL = .006

// A menu can cover less than the normal change threshold. Count only pixels
// that still look like the candidate in both following samples. Require some
// 2x2 patches too, so scattered text or codec noise doesn't count as a panel.
function stableDetail(samples, previous, index, width) {
  if (index + 2 >= samples.length) return false
  const before = samples[previous].rgba, frame = samples[index].rgba
  const next = samples[index+1].rgba, later = samples[index+2].rgba
  const stable = new Uint8Array(frame.length / 4)
  let pixels = 0, patches = 0
  for (let p = 0; p < stable.length; p++) {
    const i = p * 4
    if (!changed(before,frame,i) || !changed(before,next,i) || !changed(before,later,i)) continue
    if (changed(frame,next,i) || changed(frame,later,i)) continue
    stable[p] = 1
    pixels++
    if (p >= width && p % width && stable[p-1] && stable[p-width] && stable[p-width-1]) patches++
  }
  const minimum = stable.length * DETAIL
  return pixels >= minimum && patches >= minimum / 2
}

// Prefer stable frames over mid-scroll frames. Collapse consecutive near-duplicates,
// then rank transitions by magnitude if a long recording exceeds the review budget.
export function detect(samples, width, threshold = BALANCED, budget = LIMIT) {
  if (!samples.length) return []
  const selected = []
  const delta = (i, j) => compare(samples[i].rgba, samples[j].rgba, width)
  const last = samples.length - 1
  for (let i = 0; i <= last; i++) {
    const quiet = i === last || delta(i, i + 1).ratio < Math.min(.014, threshold * .6)
    if (!quiet && i !== 0) continue
    const prev = selected.at(-1)
    if (prev) {
      if (i !== last && samples[i].t - samples[prev.index].t < .45) continue
      const {ratio} = delta(prev.index, i)
      if (ratio < threshold) {
        if (threshold !== BALANCED || ratio < DETAIL) continue
        if (!stableDetail(samples, prev.index, i, width)) continue
      }
      selected.push({index: i, score: ratio})
    } else selected.push({index: i, score: Infinity})
  }
  if (selected.length > budget) {
    selected.at(-1).score = Infinity
    selected.sort((a,b) => b.score - a.score).splice(budget)
    selected.sort((a,b) => a.index - b.index)
  }
  return selected.map(({index}) => samples[index].t)
}

// A change centroid is only a suggestion. It is not a recorded pointer position.
export function suggest(a, b, width) {
  const {ratio, x, y} = compare(a, b, width)
  if (ratio > .55 || ratio < .001) return {x: .5, y: .5}
  return {x: clamp(x, .03, .97), y: clamp(y, .03, .97)}
}

// Read data only. Never insert the input document into a DOM or execute its scripts.
export function readTour(text) {
  const input = text.trimStart()
  if (input.startsWith('{')) return parseProject(JSON.parse(input))
  const tag = '<script type="application/json" id="tour">'
  const offset = input.indexOf(tag)
  const end = input.indexOf('<\/script>', offset + tag.length)
  if (offset === -1 || end < 0) throw Error('Missing tour data')
  const data = JSON.parse(input.slice(offset + tag.length, end))
  return parseProject(data.project)
}
