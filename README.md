<p align="center">
  <img src="docs/art/noon.svg" width="100%" alt="SUNKEEPER · Nine years of light. A golden thread runs between the floating districts of Noon.">
</p>

<h3 align="center">Your sister was the sun for nine years. Tonight she fell.</h3>

<p align="center">
  <strong><a href="https://sunkeeper-noon.arham-begu.chatgpt.site/">▶ Play in browser</a></strong>　✦　<a href="https://github.com/Arham-Begani/sunkeeper-noon/releases/download/v5.0.0/sunkeeper-trailer.mp4">Full trailer · 2:20</a>　✦　<a href="media/SUNKEEPER-Noon-v5.mp4">Gameplay · 0:16</a>　✦　<a href="#play">Setup</a>　✦　<a href="#the-star">The star</a>　✦　<a href="#six-districts">The city</a>　✦　<a href="#controls">Controls</a>　✦　<a href="#inside-the-game">Inside the game</a>
</p>

You are Tavi, a courier in a city that has forgotten how to get dark. Your little sister Iri has fallen out of the sky, exactly as young as you remember her. In your hand is the day she disappeared.

Open your fist and the street remembers, too.

<p align="center">
  <a href="docs/art/market.jpg"><img src="docs/art/daybreak.gif" width="82%" alt="In-game capture of Tavi opening the star, raising a broken bridge and running across it."></a><br>
  <sub>THE DRIFT MARKET　 /　 Captured in the v5 browser build　 /　 <a href="docs/art/market.jpg">Still with the interface</a></sub>
</p>

<p align="center">
  <a href="https://github.com/Arham-Begani/sunkeeper-noon/releases/download/v5.0.0/sunkeeper-trailer.mp4"><img src="media/trailer-poster.jpg" width="82%" alt="SUNKEEPER trailer poster. Download the full two-minute, twenty-second film."></a><br>
  <sub><a href="https://github.com/Arham-Begani/sunkeeper-noon/releases/download/v5.0.0/sunkeeper-trailer.mp4">DOWNLOAD THE TRAILER</a>　 /　 02:20　 /　 Captured in the game</sub>
</p>

## Play

**[Play SUNKEEPER online](https://sunkeeper-noon.arham-begu.chatgpt.site/)** in a WebGL 2 browser. No account or installation required.

[Download the standalone game](https://github.com/Arham-Begani/sunkeeper-noon/releases/download/v5.0.0/SUNKEEPER.html) and open it in your browser, or [get the web build](https://github.com/Arham-Begani/sunkeeper-noon/releases/download/v5.0.0/SUNKEEPER-web.zip) to host it yourself.

Choose **New journey** for the story. Choose **Short tour** for six playable moments, including a shot at the first chain in the Hollow Crown. The tour leaves your campaign save alone.

Use a modern browser with **WebGL 2** and hardware acceleration. A landscape screen gives the touch controls room. For a local build, install Node.js 22 or newer with npm, plus Python 3 for the included server.

```sh
git clone https://github.com/Arham-Begani/sunkeeper-noon.git
cd sunkeeper-noon
npm ci
npm run build
npm run serve
```

Open **[127.0.0.1:8000](http://127.0.0.1:8000)**. For an offline copy, run `npm run single` and open `SUNKEEPER.html` directly. Both builds contain the models, fonts, music and voices. Saves stay in the current browser.

**First crossing**　Walk up to the broken arch. Open the star with **Q** or **Star**. Give the stones a moment to rise, then run across. Try closing the star once your feet reach the far terrace.

## The star

The light reaches nine years into the past. Everything outside it stays in the present. In the Drowned Choir you need to ring a bell across a frozen lake. Open the star in your hands and the ice under your boots melts. **Throw it.** The bell can have daylight while you keep the night.

| Under the star | Outside its reach |
| --- | --- |
| Fallen masonry climbs back into place. | Stone crossings fall away. |
| Water flows and bronze melts. | Ice and hardened bronze carry your weight. |
| Machinery moves. | Cranes stop where you leave them. |
| The Hush burns away. | The Hush hunts. |

At a brass crescent, seat the star and ride the thread it draws through the sky. On a gold ring, open it to witness an **Echo**. Each of the eleven memories gives you another second of light.

<p align="center">
  <img src="docs/art/thread.jpg" width="49%" alt="Tavi seats the star in a brass crescent as a thread reaches across the sky.">
  <img src="docs/art/crown.jpg" width="49%" alt="At the Hollow Crown, the Tollkeeper towers over three chained anchors.">
</p>

## Six districts

| Crossing | What to watch for |
| --- | --- |
| **I　The Drift Market** | Look for the people who stopped halfway through an ordinary day. |
| **II　The Kite Gardens** | Open the kite. Change from day to night in midair so the next landing holds. |
| **III　The Bell Foundry** | Freeze a crane in place and watch for the flash in a Collector’s eye. |
| **IV　The Drowned Choir** | Keep your footing while you send daylight across the lake. |
| **V　The Inverted Archive** | Time the transfer between two moving platforms. |
| **VI　The Hollow Crown** | Learn where a sun dish sends the light. Break the Tollkeeper’s chains. |

**Sixteen people can wake up.** Every one remembers a particular day they could give away. The number who answer you changes what you can ask of the city at the end.

<details>
<summary><b>After the credits　✦　Three endings and their conditions</b></summary>

* **A Short Day** — Ask the city before everyone has woken.
* **Afternoon** — Wake all sixteen, then ask. Check the ledger for 3,286 days.
* **Noon, Again** — Offer to take Iri’s place.

The [design notes](DESIGN.md) explain Tavi’s drawing, Iri’s bargain and the missing day.

</details>

## Controls

| Action | Keyboard and mouse | Gamepad |
| --- | --- | --- |
| Move · look | **WASD** · mouse or arrow keys | Left · right stick |
| Jump · glide with the kite | **Space** · hold | A · hold |
| Dash | **Shift** | B |
| Open or close | **Q** or right click | Y |
| Throw or recall | **F** or left click | Right trigger |
| Wake someone · seat the star | **E** | X |
| Pause | **Esc** | Start |
| Skip a scene · hide the interface | **Enter** · **H** | |

On touchscreens, use the left stick, drag the view and tap the action buttons. **Menu → Last safe ground** brings you back after a bad landing. **Story** keeps your memories and current objective together. **Settings** includes subtitles, camera sway, graphics quality and Story mode for unlimited light and protection from hits.

## Inside the game

[Films, build notes and credits](docs/RELEASE.md)

| System | Start here |
| --- | --- |
| A world that runs at 120 simulation steps per second | [Simulation](src/sim.js) · [district layouts](src/levels.js) · [tour](src/tour.js) |
| Two dates occupying one street | [Materials](src/render/materials.js) · [moving props](src/render/phys.js) · [districts](src/render/district.js) |
| Clouds, shafts of light and colour grading | [Sky](src/render/sky.js) · [render pipeline](src/render/gfx.js) |
| Eleven story scenes and 188 voice clips | [Dialogue](src/script.js) · [direction](src/acting.js) · [scenes](src/scenes.js) · [faces](src/render/face.js) |
| Feet, cloth and animation | [Gait](src/render/gait.js) · [character rig](src/render/character.js) |

<details>
<summary><b>Build verification and browser tests</b></summary>

Run these from the repository root after installing dependencies. The browser tests use Playwright Chromium. You can also set the environment variable <code>CHROME</code> to an installed Chromium executable.

```sh
npm test
npm run build
npx playwright install chromium
node tests/controls.mjs
npm run test:tour
npm run test:browser
node tests/browser.mjs quick
node tests/browser.mjs take
node tests/things.mjs
```

The route tests drive the simulation. The browser campaign tests advance the clock and skip scene playback, with rendering disabled during traversal. The controls test sends keyboard, mouse and emulated touch events to the built game, including a check for subtitles covering the joystick.

</details>

<details>
<summary><b>Credits and the development archive</b></summary>

SUNKEEPER by Arham Begani. The characters, masonry, shaders, score and effects were made for the game. [Three.js](https://threejs.org/) provides the renderer under MIT. [Poly Haven](https://polyhaven.com/) supplied CC0 materials and scanned props. The score uses the MuseScore General soundfont. The voices use [ElevenLabs](https://elevenlabs.io/) under the originating account’s terms. Marcellus, Alegreya and Alegreya Sans use the SIL Open Font License. See the [original build notes](README-v5.md) and [asset tools](tools/assets/) for details.

The [v3 game](legacy/v3/), [concept sheet](reference/SUNKEEPER-Concept-Art.png), [Echoes film](media/SUNKEEPER-Echoes.mp4) and [Borrowed Sun archive](reference/archive/) document earlier versions. Run `node tools/restore-film.mjs` to join the three parts of Borrowed Sun and verify the original MP4. The game needs none of these files at runtime.

</details>

<p align="center"><br>✦　　✧　　✦<br><i>They named it Noon so nobody would ask what came after.</i></p>
