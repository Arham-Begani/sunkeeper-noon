// Real browser input against dist. tools/play freezes the frame clock so that
// the same joystick gesture can be checked on fast GPUs and slow software renderers.
import assert from 'node:assert/strict'
import {launch} from '../tools/play.mjs'

for (const touch of [false, true]) {
  const {p, errs, go, close} = await launch(touch ? {w:844, h:390, touch} : {w:1120, h:630})
  const mode = touch ? 'touch' : 'desktop'
  const press = name => p.getByRole('button', {name, exact:true})[touch ? 'tap' : 'click']()
  const ready = () => p.waitForFunction(() => !SK.game.busy && SK.game.tour?.i === 0)
  const read = () => p.evaluate(() => {
    const {sim, state, input} = SK.game
    return {z:sim.p.z, y:sim.p.y, ground:!!sim.p.ground, open:sim.star.open, state, yaw:input.yaw}
  })
  try {
    await go(.2)
    await press('Short tour')
    await ready()
    await go(.6)
    const start = await read()
    let session
    if (touch) {
      const box = await p.locator('#stick').boundingBox()
      session = await p.context().newCDPSession(p)
      // The subtitles used to steal these touches on a landscape phone.
      const pt = {x:box.x+box.width/2, y:box.y+box.height*.17, id:1}
      assert(await p.evaluate(({x,y}) => !!document.elementFromPoint(x,y)?.closest('#stick'), pt),
        'A layer is blocking the joystick')
      await session.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[pt]})
      await p.waitForFunction(() => SK.game.input.sz > .5, null, {timeout:5000})
    } else await p.keyboard.down('w')
    await go(.95)
    if (touch) await session.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]})
    else await p.keyboard.up('w')
    assert((await read()).z > start.z+2)
    if (touch) await press('Star')
    else await p.keyboard.press('q')
    await go(.95)
    const day = await read()
    assert(day.open)
    if (touch) await press('Jump')
    else await p.keyboard.press('Space')
    await go(.16)
    const jump = await read()
    assert(!jump.ground && jump.y > day.y)
    if (touch) await press('Menu')
    else {
      await p.mouse.click(540,320)
      await p.mouse.move(590,320)
      await go(.1)
      assert.notEqual((await read()).yaw, jump.yaw)
      await p.keyboard.press('Escape')
    }
    await go(.2)
    assert.equal((await read()).state, 'pause')
    await press('Leave to title')
    await p.waitForFunction(() => SK.game.state === 'title' && !SK.game.busy)
    await press('Short tour')
    await ready()
    await go(.2)
    const restart = await read()
    assert.equal(restart.z, start.z)
    assert(!restart.open)
    assert.deepEqual(errs, [])
    console.log(mode, 'passed movement, star, jump, pause, title and restart')
  } finally { await close() }
}
