# Sunkeeper: the idea

You carried your sister to the sun. Tonight she fell out of it.

## One verb

The star you carry is the day she was taken. **Open it, and a sphere around you is nine years ago.** Rubble hanging in the dark flies back into bridges, grass grows, lanterns light and people who stopped mid-step start moving. Shut it and it is tonight again.

Every system comes from that one action.

| By day (star open) | By night (star shut) |
|---|---|
| Broken stone holds its shape, so bridges exist | Water holds still, so falls and canals are ice |
| Bronze runs molten | Bronze is a floor |
| Machines run | Machines stop where they are |
| The Hush burns | The Hush hunts you |
| Frozen people can be woken | Collectors can be blinded by opening the star at the white flash |

- **Throw** the star to put the day somewhere you aren't. Ring a bell across a frozen lake without melting the ice you're standing on.
- **Seat** it in a brass crescent to stitch a thread of light between islands, then ride it.
- **Glide** on the kite she left with Nima.
- **Echoes.** A gold ring on the ground marks a place where something happened. Open the star on it and the light plays the moment back in front of you. There are eleven, they are the backstory, and each one adds a second of light.
- **Sun dishes.** Throw the star into a bronze dish and the day opens at its twin somewhere else, while you cross in the dark. The Crown can't be climbed without one.
- **Gifts.** The key person in each district gives you something when they wake: a kite, a fourth heart, a longer opening in a Collector's eye, a slower Hush, a star that refills twice as fast.
- Light lasts 12 seconds and refills in 3. The nine petals on the HUD are the nine years.

## The world

The city is called Noon. They named it that so nobody would ask what came after. The real sun went out a century ago. The Crown worked out that a day you haven't lived yet is still full of light, and that children have the most of them. One child, nine years, 3,287 days.

When the light fails, the Hush stops people where they stand. They are the **Stilled**.

## The story (spoilers)

**Tavi**, 16, is an unreliable narrator, and his confession comes in three steps: "They took my sister." → "I carried her." → his own mark on the contract, a child's drawing of a sun. He couldn't write. The player has been looking at that drawing on his cape since the first minute.

**Iri** went in at six and hasn't aged. Every time you open the star she lives one of her stored days, so she grows up beside you: 6, 8, 10, 12, 14, 15. Her voice and her silhouette change with her.

**Her confession** is the last turn. He couldn't read, so she read him the paper, and she lied about what it said. He was freezing. It was the best plan a six-year-old had.

**The Tollkeeper** was the first courier. He carried his own daughter. "If there was another way, then I burned her for nothing. So there is no other way."

**The way out** is arithmetic. One child can give 3,287 days, or 3,287 people can give one each. Nobody ever asked. Each person you wake gives up one particular day and brings their neighbours. If you find all sixteen, the count reaches 3,286. The last day is yours, and Iri won't let you give the one you offer.

| Ending | How |
|---|---|
| Afternoon | Wake all sixteen, then ask the city. The sun rises, and then it moves. |
| A Short Day | Ask with fewer than sixteen |
| Noon, Again | Take her place. Iri narrates the opening, and starts telling his lie. |

### Making sure people follow it

The first version hid too much. Now the first line is the whole premise ("This is Noon. The sun here is a child."), Iri says what is at stake before you leave the square, each district opens with a spoken line about what has changed and why you are still climbing, and the goal on screen is written as a reason, not a marker. The twist still lands because Tavi says "they took her" out loud, early, and the Echoes quietly disagree with him.

## Six districts

| | Iri | Teaches | Set piece |
|---|---|---|---|
| The Drift Market | 6 | Opening the star, gliding | The market wakes. First thread. |
| The Kite Gardens | 8 | Ice, swapping in mid-air, the Hush | Riding wind up to the kites. The letters. |
| The Bell Foundry | 10 | Molten bronze, Collectors, machines | Throwing your sister at a very large bell |
| The Drowned Choir | 12 | Throwing the star with something at stake | Two bells across a frozen nave |
| The Inverted Archive | 14 | Moving platforms, then losing the star entirely | The ledger. The run in the dark. |
| The Hollow Crown | 15 | Everything | The stair from the prologue, the Tollkeeper, the asking |

After the ledger she asks to be shut in the dark. The star stops working and you finish the level without it. That is the story told as a mechanic, and it's the part to protect if anything gets cut.

## What stayed from v3

The six districts' names, Nima, Orin and Ama, the kites and letters, the brass crescents, jump-swap-land platforming (amber and cyan are now day and night), parrying on the white flash, two bells in either order, three chains on the Tollkeeper, and a choice at the end.

What went: the amber and cyan gravity switch as its own system, the Clock Without Hands and its dials, and the two pinned streets. Their jobs moved into day and night, the bells, and the people you wake.

## Things remember too

Crates, vases, baskets, fruit and books are loose. You can shove them, dash through them, knock them off an edge or let a bridge go out from under them, and vases break. Open the star over the place where something used to stand and it goes back there: the pieces lift off the floor, find each other, and the vase is whole. It is the idea of the game at the size of a pot. None of it touches the simulation, so it can never block the way.

## How scenes are shot

Every line has a face for the person saying it and a face for the person hearing it (`src/acting.js`). Mouths follow the recording twenty times a second (`tools/assets/lips.py`). Eyes go to whoever matters and the head follows. Cameras come in on the listener as often as the speaker, because most of this story is somebody hearing something.
