# SUNKEEPER · Noon

A star holds a single day from nine years ago. Throw it to raise a bridge, shut it to cross ice and decide who pays for tomorrow’s sunrise.

## The films

- [Full trailer · 2 min 20 s](https://github.com/Arham-Begani/sunkeeper-noon/releases/download/v5.0.0/sunkeeper-trailer.mp4) — recorded inside the game. [Poster](../media/trailer-poster.jpg)
- [Short cut · 16 seconds](../media/SUNKEEPER-Noon-v5.mp4) — the Drift Market, the Drowned Choir and the Hollow Crown. These shots use fixed simulation steps, keyboard inputs, the game’s Crown score and a separate title card. The frame cadence of the edit does not measure real-time performance.
- [Development archive](../legacy/v3/) — the earlier campaign. The Echoes and Borrowed Sun films document earlier versions.

## Build and verification

Run `npm ci`, then `npm run build`. Serve the contents of `dist/` from any static web server. Run `npm run single` to generate the self-contained offline edition. Progress stays in local browser storage.

The simulation tests cover the fast and complete routes. The Chromium campaign checks advance the simulation without rendering each frame and skip scene playback. [The input checks](../tests/controls.mjs) cover movement, opening the star, jumping, pausing, returning to the title and restarting. They also check that subtitles allow touches through to the landscape joystick.

## Credits and notices

See the [original production notes](../README-v5.md) for asset sources. The font and Three.js licenses are in [public/licenses](../public/licenses). Character voices were generated using ElevenLabs and processed for this production. Third-party rights remain with their holders.
