// Run with `npx --no-install jiti scripts/driver.test.ts`.
import assert from "node:assert/strict"
import test from "node:test"
import { driver } from "../app/about/driver"
import { simulation, type Point } from "../app/about/simulation"

function playground(fps: number) {
    const world = simulation()
    const pilot = driver(true)
    function tick(input = { x: 0, z: 0 }) {
        const command = pilot.drive(world, 1 / fps, input)
        world.advance(1 / fps, command, false, 1.4)
        world.updateGoal(() => true)
        return command
    }
    function release() {
        for (let i = 0; i < 2 * fps && pilot.phase === "watching"; i++) tick()
    }
    return { world, pilot, tick, release }
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

for (const fps of [24, 60, 144]) {
    test(`a closed loop collects the ring during imitation at ${fps} Hz`, () => {
        const { world, pilot, tick, release } = playground(fps)
        for (let i = 0; i < 3 * fps; i++) {
            const angle = 2 * Math.PI * i / (3 * fps)
            tick({ x: .45 * Math.sin(angle), z: .45 * Math.cos(angle) })
        }
        release()
        const guide = pilot.guide
        assert.ok(guide)
        assert.ok(distance(guide[guide.length - 1], world.goal) < 1e-6)
        // The route still bends to both sides of the direct line.
        const start = guide[0], dx = world.goal.x - start.x, dz = world.goal.z - start.z
        const turns = guide.map(p => dx * (p.z - start.z) - dz * (p.x - start.x))
        assert.ok(Math.min(...turns) < -.1 && Math.max(...turns) > .1)

        const score = world.reward
        for (let i = 0; i < 3 * fps && world.reward === score; i++) tick()
        assert.equal(world.reward, score + 1)
        assert.equal(pilot.phase, "mimicking")
        tick()
        assert.equal(pilot.guide, null)
        assert.equal(pilot.phase, "seeking")
    })
}

test("a pause survives the turn toward the ring and manual input cancels the guide", () => {
    const { pilot, tick, release } = playground(60)
    for (let i = 0; i < 120; i++) {
        if (i < 22) tick({ x: .64, z: 0 })
        else if (i < 65) tick()
        else tick({ x: 0, z: .55 })
    }
    release()
    const pause = pilot.guide?.filter(p => p.t > .85 && p.t < 1.06)
    assert.ok(pause && pause.length > 1)
    assert.ok(distance(pause[0], pause[pause.length - 1]) < .05)
    const input = { x: -1, z: 0 }
    assert.deepEqual(tick(input), input)
    assert.equal(pilot.phase, "watching")
    assert.equal(pilot.guide, null)
    pilot.reset(false)
    for (let i = 0; i < 180; i++) assert.deepEqual(tick(), { x: 0, z: 0 })
})

test("a straight run into a block recovers and reaches the ring behind it", () => {
    const { world, tick, release } = playground(60)
    // Place the start and ring on opposite sides of the block at (2.9, -1.36).
    world.position.z = -1.36
    world.goal.x = 5
    world.goal.z = -1.36
    for (let i = 0; i < 36; i++) tick({ x: 1, z: 0 })
    release()
    for (let i = 0; i < 6 * 60 && !world.reward; i++) tick()
    assert.equal(world.reward, 1)
})
