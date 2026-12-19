import { launch } from './shared.js'

launch({
  title: 'Afterglow',
  id: 'afterglow',
  tip: 'Tap or use arrows and Enter. Flip a light and its neighbors to turn them all off.',
  scene({ services: { canvas, score, save } }) {
    const g = canvas.getContext('2d')
    let board, moves, cursor
    function flip(i) {
      for (const offset of [-4, -1, 0, 1, 4]) {
        const j = i + offset
        if (j >= 0 && j < 16 && Math.abs((j % 4) - (i % 4)) <= 1) board[j] = !board[j]
      }
    }
    function status() {
      const best = save.read('best')
      score((board.some(Boolean) ? 'Moves ' : 'Solved in ') + moves + '  ·  Best ' + (best ?? '—'))
    }
    function reset() {
      board = Array(16).fill(false)
      ;[0, 6, 9, 15].forEach(flip)
      cursor = -1
      moves = 0
      status()
    }
    return {
      enter: reset,
      action(type, p) {
        if (type === 'reset' || (type === 'press' && p === 'reset')) return reset()
        if (!board.some(Boolean)) return
        if (type === 'press') {
          if (cursor < 0) cursor = 0
          if (p === 'left' && cursor % 4 > 0) cursor--
          if (p === 'right' && cursor % 4 < 3) cursor++
          if (p === 'up' && cursor >= 4) cursor -= 4
          if (p === 'down' && cursor < 12) cursor += 4
          if (p !== 'choose' && p !== 'jump') return
          flip(cursor)
        } else {
          if (type !== 'pointerdown') return
          cursor = -1
          const size = Math.min(p.width, p.height) * 0.84
          const x = Math.floor(((p.x - p.width / 2) / size + 0.5) * 4),
            y = Math.floor(((p.y - p.height / 2) / size + 0.5) * 4)
          if (x < 0 || y < 0 || x > 3 || y > 3) return
          flip(x + 4 * y)
        }
        moves++
        if (!board.some(Boolean) && moves < save.read('best', Infinity)) save.write('best', moves)
        status()
      },
      draw({ width: w, height: h, dpr }) {
        g.setTransform(dpr, 0, 0, dpr, 0, 0)
        g.clearRect(0, 0, w, h)
        const s = Math.min(w, h) * 0.21
        board.forEach((on, i) => {
          const x = w / 2 + ((i % 4) - 1.5) * s,
            y = h / 2 + (Math.floor(i / 4) - 1.5) * s
          const tile = g.createLinearGradient(x, y - s * 0.5, x, y + s * 0.5)
          tile.addColorStop(0, on ? '#ffe8a9' : '#304063')
          tile.addColorStop(1, on ? '#ff9857' : '#1a2444')
          g.fillStyle = tile
          g.shadowColor = on ? '#ffb75270' : '#090c26'
          g.shadowBlur = on ? s * 0.19 : 4
          g.beginPath()
          g.roundRect(x - s * 0.45, y - s * 0.45, s * 0.9, s * 0.9, s * 0.15)
          g.fill()
          g.shadowBlur = 0
          g.strokeStyle = i === cursor ? '#7cfff3' : on ? '#ffeec8' : '#46557a'
          g.lineWidth = i === cursor ? 4 : 1
          g.stroke()
          g.fillStyle = on ? '#fff6ce' : '#526685'
          g.beginPath()
          g.arc(x, y, s * 0.095, 0, 2 * Math.PI)
          g.fill()
        })
      },
    }
  },
})
