import * as T from 'three'
import { launch } from './shared.js'
let renderer, camera
launch({
  title: 'Sunstep',
  id: 'sunstep',
  tip: 'Space or tap to jump. Clear the coral barriers.',
  adaptive: true,
  resize({ width, height, dpr }) {
    renderer.setPixelRatio(dpr)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.position.x = Math.min(2.2, camera.aspect * 1.3)
    camera.lookAt(0, 0.65, -3)
    camera.updateProjectionMatrix()
  },
  scene({ random, services: { canvas, score, save } }) {
    const scene = new T.Scene()
    if (!canvas.getContext('webgl2', { antialias: true })) {
      score('WebGL 2 unavailable')
      throw new Error('Sunstep needs WebGL 2. Enable hardware acceleration or try Drift.')
    }
    renderer = new T.WebGLRenderer({ canvas, antialias: true })
    camera = new T.PerspectiveCamera(54, 1, 0.1, 80)
    camera.position.set(2.2, 3.4, 6)
    camera.lookAt(0, 0.65, -3)
    scene.background = new T.Color(0xffbc96)
    scene.fog = new T.FogExp2(0xffbc96, 0.058)
    scene.add(new T.HemisphereLight(0xfff4ed, 0x8973bc, 2))
    const sun = new T.DirectionalLight(0xffefd5, 2.7)
    sun.position.set(5, 8, -3)
    scene.add(sun)
    const geo = new T.BoxGeometry(),
      mats = new Map()
    function box(x, y, z, w, h, d, color) {
      if (!mats.has(color)) mats.set(color, new T.MeshStandardMaterial({ color }))
      const m = new T.Mesh(geo, mats.get(color))
      m.scale.set(w, h, d)
      m.position.set(x, y, z)
      scene.add(m)
      return m
    }
    box(0, -0.25, -16, 5, 0.5, 46, 0x35346a)
    for (const side of [-1, 1]) {
      box(side * 2.39, 0.01, -16, 0.1, 0.02, 46, 0xffdc88)
      box(side * 2.6, -0.28, -16, 0.14, 0.47, 46, 0xf3657a)
    }
    const orb = new T.Mesh(
      new T.SphereGeometry(3, 32, 20),
      new T.MeshBasicMaterial({ color: 0xfff2ab, fog: false }),
    )
    orb.position.set(-7, 6, -31)
    scene.add(orb)
    const hero = box(0, 0.4, 0, 0.8, 0.8, 0.8, 0x51ffe0)
    const gate = box(0, 0.36, -12, 4.8, 0.72, 0.42, 0xfd4752)
    const pillars = []
    for (let i = 0; i < 36; i++) {
      const h = 1 + random() * 7
      pillars.push(
        box((i % 2 ? 1 : -1) * (4 + random() * 6), h / 2 - 2, 4 - i * 1.1, 1.5, h, 1.5, 0x795585),
      )
    }
    let v, lost, count, passed
    function status() {
      score((lost ? 'Crashed · ' : 'Cleared ') + count + '  ·  Best ' + save.read('best', 0))
    }
    function reset() {
      v = count = 0
      lost = passed = false
      gate.position.z = -13
      hero.position.y = 0.4
      status()
    }
    return {
      enter: reset,
      action(type, p) {
        if (type === 'reset' || (type === 'press' && p === 'reset')) reset()
        if (
          (type === 'pointerdown' || (type === 'press' && p === 'jump')) &&
          !lost &&
          hero.position.y <= 0.4
        )
          v = 7
      },
      update(dt) {
        if (lost) return
        const travel = dt * Math.min(14, 6 + count * 0.4)
        for (const m of pillars) {
          m.position.z += travel
          if (m.position.z > 6) m.position.z -= 40
        }
        v -= 18 * dt
        hero.position.y = Math.max(0.4, hero.position.y + v * dt)
        gate.position.z += travel
        if (Math.abs(gate.position.z) < 0.61 && hero.position.y < 1.12) {
          lost = true
          status()
        }
        if (!passed && gate.position.z > 0.61) {
          passed = true
          count++
          if (count > save.read('best', 0)) save.write('best', count)
          status()
        }
        if (gate.position.z > 5) {
          passed = false
          gate.position.z = -10 - random() * 6
        }
      },
      draw() {
        renderer.render(scene, camera)
      },
      exit() {
        orb.geometry.dispose()
        orb.material.dispose()
        geo.dispose()
        for (const m of mats.values()) m.dispose()
        renderer.dispose()
      },
    }
  },
})
