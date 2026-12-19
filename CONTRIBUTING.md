# Contributing

Use Node.js 22 or newer and Google Chrome. Run `npm ci` followed by `npm run check`. Edit sources rather than generated HTML. Keep the simulation in src/index.js independent of browser globals. Include a regression test for behavioral changes.

For a new gameplay feature, describe the controls and show a small example. Test keyboard and touch input, pause, restart, a narrow screen and an offline export. Only include assets you have the right to distribute.

For bug reports include the example, browser, operating system, steps to reproduce and expected result. Remove private data before attaching console logs.
