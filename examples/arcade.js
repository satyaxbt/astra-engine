import { pool } from '../src/index.js'
import { launch } from './shared.js'
launch({
  title: 'Drift',
  id: 'drift',
  tip: 'Move with A / D or drag. Catch the falling stars before they slip away.',
  scene({ down, random, services: { canvas, score, save } }) {
    const g = canvas.getContext('2d')
    const sparks = pool(36, () => ({}))
    let x, y, target, stars, misses, drag
    function next() {
      target = 0.09 + random() * 0.82
      y = -0.04
    }
    function status() {
      score(
        misses === 3
          ? 'Game over · ' + stars + ' stars · Best ' + save.read('best', 0)
          : 'Stars ' + stars + '  ·  Lives ' + (3 - misses),
      )
    }
    function reset() {
      sparks.clear()
      stars = misses = 0
      x = 0.5
      drag = null
      next()
      status()
    }
    return {
      enter: reset,
      action(type, p) {
        if (type === 'reset' || (type === 'press' && p === 'reset')) reset()
        if (type === 'pointerdown' || (type === 'pointermove' && p.buttons)) drag = p.x / p.width
        if (['pointerup', 'pointercancel', 'cancel'].includes(type)) drag = null
      },
      update(dt) {
        for (const s of sparks) {
          s.life -= dt
          if (s.life <= 0) {
            sparks.release(s)
            continue
          }
          s.x += s.dx * dt
          s.y += s.dy * dt
          s.dy += dt * 0.86
        }
        if (misses === 3) return
        x = Math.max(
          0.09,
          Math.min(0.91, drag ?? x + (Number(down('right')) - Number(down('left'))) * dt * 0.9),
        )
        y += dt * Math.min(1.25, 0.46 + stars * 0.04)
        if (y >= 0.85) {
          if (Math.abs(x - target) < 0.115) {
            stars++
            for (let i = 0; i < 16; i++) {
              const s = sparks.acquire()
              if (s)
                Object.assign(s, {
                  life: 0.5,
                  x: target,
                  y,
                  dx: 0.17 * Math.cos(i * 2.4),
                  dy: -0.12 - (0.35 * (i % 5)) / 4,
                })
            }
          } else misses++
          if (stars > save.read('best', 0)) save.write('best', stars)
          next()
          status()
        }
      },
      draw({ width: w, height: h, dpr }) {
        g.setTransform(dpr, 0, 0, dpr, 0, 0)
        g.clearRect(0, 0, w, h)
        for (let i = 0; i < 85; i++) {
          g.fillStyle = '#7793bb'
          g.fillRect((i * 113) % w, (i * i * 41) % h, 2, 2)
        }
        for (let i = 0; i < 3; i++) {
          g.fillStyle = ['#43316e', '#262857', '#151738'][i]
          g.beginPath()
          g.moveTo(0, h)
          for (let j = 0; j <= 50; j++)
            g.lineTo(
              (w * j) / 50,
              h *
                (0.69 +
                  i * 0.08 +
                  0.04 * Math.cos(j * 0.54 + i * 4) +
                  0.085 * Math.sin(j * 0.13 + i)),
            )
          g.lineTo(w, h)
          g.fill()
        }
        for (const s of sparks) {
          g.fillStyle = '#ffda93'
          g.beginPath()
          g.arc(s.x * w, s.y * h, s.life * 7, 0, Math.PI * 2)
          g.fill()
        }
        g.shadowColor = '#71faff'
        g.shadowBlur = 16
        g.fillStyle = '#82efdf'
        g.beginPath()
        g.roundRect((x - 0.09) * w, 0.86 * h, w * 0.18, 12, 6)
        g.fill()
        g.shadowColor = '#ff9637'
        g.shadowBlur = 22
        g.fillStyle = '#ffca78'
        g.textAlign = 'center'
        g.font = '36px sans-serif'
        if (misses === 3) g.fillText('Try again', w / 2, h / 2)
        else g.fillText('✦', target * w, y * h + 10)
        g.shadowBlur = 0
      },
    }
  },
})
