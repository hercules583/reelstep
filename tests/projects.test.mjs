import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { nextIndex, readTour } from '../src/core.mjs'
import { projectExample } from '../src/projects.mjs'
import { makePlayer } from '../src/player.mjs'

// Browser rendering is checked separately. Use an in-memory canvas stand-in
// to test the scene graph and the data embedded in a portable export.
function canvasStub() {
  const ctx = new Proxy({}, { get: (target, key) => target[key] ?? (() => {}) })
  return {getContext: () => ctx, toDataURL: () => 'data:image/jpeg;base64,/9j/2Q=='}
}

test('both languages follow three labeled clicks to the board', () => {
  for (const chinese of [true, false]) {
    const doc = projectExample(chinese, canvasStub)
    const { scenes } = readTour(makePlayer(doc, chinese))
    assert.equal(scenes.length, 4)
    const actions = chinese ? ['新建项目', '使用模板', '创建项目'] :
      ['New project', 'Use template', 'Create project']
    let index = 0
    for (const action of actions) {
      const { pins } = scenes[index]
      assert.equal(pins.length, 1)
      assert.equal(pins[0].label, action)
      index = nextIndex(scenes, index, pins[0].to)
    }
    assert.equal(index, 3)
    assert.equal(scenes[index].pins.length, 0)
    assert.match(scenes[index].note, chinese ? /没有创建真实项目/ : /No project was created/)
  }
})

test('the bundled HTML example reopens with the same instructions and destinations', () => {
  const html = readFileSync(new URL('../examples/demo.html', import.meta.url), 'utf8')
  const guide = readTour(html)
  const withoutImages = doc => doc.scenes.map(({image, ...step}) => step)
  const source = projectExample(true, canvasStub)
  assert.equal(guide.title, source.title)
  assert.deepEqual(withoutImages(guide), withoutImages(source))
  assert.equal(new Set(guide.scenes.map(step => step.image)).size, 4)
  assert.doesNotMatch(html, /<(script|img|audio|video)\b[^>]*\bsrc=["']https?:/i)
})
