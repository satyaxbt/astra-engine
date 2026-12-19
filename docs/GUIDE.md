# Make your first change

[Generate an arcade project](../README.md#quick-start). Run `npm run dev` inside the new folder. The project has its own engine copy, build script and dependencies. Open the printed URL and refresh after each edit.

## Turn Drift into a faster game

1. In game.js change title to "Meteor Run" and id to "meteor-run". The ID separates save data.
2. Find the speed expression in update. Change `0.46 + stars * 0.04` to `0.6 + stars * 0.06`. Keep the upper bound to limit the difficulty.
3. In draw, change the star color from #ffca78 to #ff897a. Adjust the tip near the title.
4. Try dragging, holding A/D, pressing R and pausing during a catch. Check that the best score survives a refresh on localhost.

The simulation updates in seconds. Keep gameplay changes in update or action. Draw can run more often than update.

## Add assets

Import local files from game.js. These are examples of the data types returned by the build.

~~~js
import portrait from './portrait.webp'
import sound from './catch.ogg'
import model from './hero.glb'
import shader from './water.glsl'

const image = new Image()
image.src = portrait
const catchSound = new Audio(sound)
// Start audio after a user gesture. A GLB import is a Uint8Array.
// Pass the GLB bytes to your model loader. The shader import is a string.
~~~

PNG, JPG, SVG, WebP, OGG and MP3 imports become data URLs. Use embedded textures for GLB files. Keep CSS in shell.html and preserve the ASTRA script marker. If adding third-party code or assets, include their required notices.

## Use a coding assistant

Open the generated folder in your editor. A useful first prompt is

> Read game.js and shared.js. Add a gold star every fifth catch. It grants one extra life up to three. Keep A/D and dragging, reuse the particle pool, and keep best scores compatible. Build the HTML, test a catch, a miss and restart, then report how the exported size changed.

Verify output by playing the game. AI services are optional and no keys are needed to run ASTRA. Never embed private credentials in a browser export.

## Share a build

Run `npm run build` and open dist/index.html with the network disabled. Check the console for failed requests. Upload the contents of dist/ to a static host. For the engine gallery, keep all four HTML files together.

| Symptom | What to try |
| --- | --- |
| Port is busy | Stop the other server or set PORT before running npm run dev. In PowerShell use `$env:PORT=4180`. |
| Keys do nothing | Click the game canvas to focus it. |
| No WebGL 2 | Enable hardware acceleration in your browser or start with a Canvas template. |
| File works locally but fails after a change | Build again, check file name capitalization, and import assets instead of fetching local paths. |
| No save after reopening a file | Try localhost or HTTPS and allow site storage. |
| Destination already exists | Choose an unused directory. The generator deliberately avoids overwriting files. |
