# SUNKEEPER

A third-person story adventure that runs in the browser. You carry a star that rebuilds a ruined city wherever its light falls. Six districts, eleven story cutscenes with acted, lip-synced faces, eleven playable flashbacks, 188 voiced lines, three endings.

The idea, world and full story are in [DESIGN.md](DESIGN.md). Version 3 is kept in [legacy/v3](legacy/v3).

## Run it

```
npm install
npm run build
npm run serve        # http://127.0.0.1:8000
```

`npm run single` also writes `SUNKEEPER.html`, the whole game in one file that opens without a server. `vercel.json` is set up, so importing the repo into Vercel deploys it as is.

## Controls

| | Keyboard and mouse | Gamepad |
|---|---|---|
| Walk, look | WASD, mouse or arrow keys | Sticks |
| Jump, hold to glide | Space | A |
| Dash | Shift | B |
| Open or shut the star | Q or right click | Y |
| Throw or recall the star | F or left click | RT |
| Wake someone, seat the star | E | X |
| Pause, skip a scene | Esc, Enter | Start |
| Hide the interface | H | |

Touch controls appear on phones and tablets. Settings has a story mode for people who only want the story: the star never runs out and hits cost nothing.

## If you get lost

The line at the top left always says what to do now and why. The Story page in the pause menu has the story so far in plain words, and every Echo you have found.

## Graphics

Auto picks a preset from the graphics chip, then adjusts resolution while you play to hold the frame rate. Settings has Low, Medium, High and Ultra, and a frame rate display.

## How it is put together

| | |
|---|---|
| `src/levels.js` | The six districts as plain data. Start here to change a level. |
| `src/sim.js` | All gameplay, 120 steps a second, no rendering. Runs in Node. |
| `src/script.js` | Every line of dialogue, and what each person gives up |
| `src/scenes.js` | Cutscenes, written as generators |
| `src/render/materials.js` | The day sphere: every surface asks how much of nine years ago is around it |
| `src/render/gfx.js`, `sky.js` | Pipeline: volumetric clouds and light shafts, ambient occlusion, bloom, depth of field, grading |
| `src/render/district.js` | Turns level data into islands, masonry, foliage and skyline |
| `src/acting.js` | How every line is played: the speaker's face, the listener's face |
| `src/render/character.js` | Rig, procedural animation, cloth |
| `src/render/gait.js` | Walking: feet planted on the real steps, legs solved to reach them |
| `src/render/face.js` | Faces: eyes that blink and look, brows, tears, and mouths that follow the voice |
| `src/render/phys.js` | Loose things: crates, vases and books that tumble and break, and mend when daylight comes back round |
| `tools/assets/` | How the materials, models, cast, voices, score and effects were made (paths assume a scratch folder) |

## Tests

`npm test` plays the campaign twice in Node through the same inputs a player has, once quickly and once waking everyone, and checks that the ledger comes to 3,286. `npm run test:browser` plays the built game in Chromium, including menus, level loads, saves and cutscenes. `node tests/things.mjs` shoves the loose props about and checks that a broken vase mends. Pass `quick` or `take` to `tests/browser.mjs` for the other endings.

## Credits

Materials and scanned props: [Poly Haven](https://polyhaven.com), CC0. Voices: performed with [ElevenLabs](https://elevenlabs.io) (Eleven v4), directed line by line; use of the recordings follows the ElevenLabs terms of the account that made them. Score rendered with the MuseScore General soundfont, MIT. Typefaces: Marcellus, Alegreya and Alegreya Sans, SIL Open Font Licence. Rendering uses [three.js](https://threejs.org), MIT. The characters, masonry, score, sound effects and shaders were made for this game.
