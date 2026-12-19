import { createGame, saves } from '../src/index.js'
import { mount } from '../src/browser.js'

export function launch({ title, tip, id, scene, resize, adaptive = false }) {
  const canvas = document.querySelector('canvas')
  canvas.setAttribute('aria-label', title + '. ' + tip)
  document.title = title
  document.querySelector('h1').textContent = title
  document.querySelector('p').textContent = tip
  const output = document.querySelector('output')
  const services = {
    canvas,
    score: (text) => {
      output.textContent = text
    },
    save: saves(id),
  }
  const game = createGame({ initial: 'main', scenes: { main: scene }, services })
  const host = mount(game, canvas, {
    resize,
    adaptive,
    keys: {
      KeyA: 'left',
      ArrowLeft: 'left',
      KeyD: 'right',
      ArrowRight: 'right',
      Space: 'jump',
      KeyR: 'reset',
      ArrowUp: 'up',
      ArrowDown: 'down',
      Enter: 'choose',
    },
  })
  const veil = document.querySelector('#veil')
  const pause = document.querySelector('#pause')
  pause.onclick = () => {
    host.pause(!game.paused)
    veil.hidden = !game.paused
    pause.textContent = game.paused ? 'Resume' : 'Pause'
    canvas.focus()
  }
  document.querySelector('#reset').onclick = () => {
    if (game.paused) pause.click()
    host.send('reset')
    canvas.focus()
  }
  canvas.focus()
}
