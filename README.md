# ASTRA Engine

**Build a browser game in JavaScript and ship a single HTML file.** Start with a playable puzzle, 2D arcade game or 3D runner. Edit the rules in one file and preview changes locally.

[Play the examples](https://satyaxbt.github.io/astra-engine/) · [Download offline games](https://github.com/satyaxbt/astra-engine/releases/latest/download/ASTRA-Examples.zip) · [Bahasa Indonesia](docs/ID.md) · [API](docs/API.md) · [Build your first game](docs/GUIDE.md)

| [![Afterglow](docs/puzzle.webp)](https://satyaxbt.github.io/astra-engine/puzzle.html) | [![Drift](docs/arcade.webp)](https://satyaxbt.github.io/astra-engine/arcade.html) | [![Sunstep](docs/runner.webp)](https://satyaxbt.github.io/astra-engine/runner.html) |
| --- | --- | --- |
| **[Afterglow](examples/puzzle.js)** · puzzle | **[Drift](examples/arcade.js)** · arcade | **[Sunstep](examples/runner.js)** · runner |
| Toggle lights with taps or arrows and Enter. Learn event-driven scenes. | Catch stars with A/D, arrows or drag. Learn movement and particle pooling. | Jump with Space or tap. Learn Three.js rendering and adaptive resolution. |

## Quick start

Install [Node.js 22+](https://nodejs.org/). Clone the repo or [download the source](https://github.com/satyaxbt/astra-engine/archive/refs/heads/main.zip) and open the extracted folder.

~~~sh
git clone https://github.com/satyaxbt/astra-engine.git
cd astra-engine
node new.js arcade ../my-game
cd ../my-game
npm install
npm run dev
~~~

Open [localhost](http://127.0.0.1:4173/). Change the title in **game.js**, save, then refresh. Stop the server with Ctrl+C. Use `puzzle` or `runner` in place of `arcade` for the other templates. The destination must be a new folder.

~~~sh
npm run build
~~~

Open **dist/index.html** directly, send it to a friend or publish the contents of **dist/** on a static host. The sample games run offline. External URLs and fetch requests you add still need a connection. The generator copies the engine source so your project can evolve independently.

## What you get

- Fixed-step simulation with a catch-up limit. Turn-based scenes can sleep between inputs.
- Keyboard and pointer actions, focus handling, pause on hidden tabs and responsive canvas sizing.
- Seeded randomness, versioned JSON saves, 2D shape tests and a bounded object pool.
- A renderer-independent core that runs in Node. Only the runner template needs Three.js and WebGL 2.
- A local development server and a single-file exporter with common asset loaders.

ASTRA grew out of the workflow behind [WINDWING](https://opengame.io/g/cc6fn92z9z). WINDWING was built first. Its assets, combat and shaders are separate. ASTRA is a code-first toolkit. You supply game-specific rendering, physics, sound and networking.

## A scene in 15 lines

~~~js
import { createGame } from './src/index.js'

const game = createGame({
  initial: 'counter',
  scenes: {
    counter: () => ({
      state: { count: 0 },
      action(type) {
        if (type === 'tap') this.state.count++
      },
    }),
  },
})
game.send('tap')
console.log(game.state.count) // 1
~~~

## Work on the engine

Run the following from the repository root. Browser tests use installed Google Chrome. The gallery and tests run without an account or API key.

~~~sh
npm ci
npm run check
npm run dev
~~~

`npm test` runs simulation and generator tests. `npm run build` creates the gallery and three games. `npm run smoke` exercises the built files in Chrome offline, including keyboard, touch emulation, saves, pause and restart. Use `node test/previews.js` after building to refresh the gallery images.

[First changes, assets and AI prompts](docs/GUIDE.md) · [Engine reference](docs/API.md) · [Contributing](CONTRIBUTING.md) · [Release notes](CHANGELOG.md)
