import weights from "./driver-weights.json"
import { separation, speed, type Point, type Simulation } from "./simulation"

const { abs, atan2, ceil, hypot, max, min, PI, round, sin, tanh } = Math
const idle = { x: 0, z: 0 }
const distance = (a: Point, b: Point) => hypot(b.x - a.x, b.z - a.z)
type Sample = Point & { t: number }
type Stroke = { progress: number, offset: number, t: number }[]
export type Phase = "off" | "ready" | "watching" | "mimicking" | "seeking"

// Pretrained with scripts/train-driver.mjs. The only inputs are world-space
// vectors from the simulation, independent of the viewport and camera zoom.
function steer(world: Simulation, pace: number): Point {
    const { goal, position, velocity, blocks } = world
    const dx = goal.x - position.x, dz = goal.z - position.z
    const span = hypot(dx, dz) || 1
    const state = [dx / span, dz / span, velocity.x / speed, velocity.z / speed, 0, 0, 0, 0, 0, 0, 0, 0]
    let wall
    for (const block of blocks) {
        if (abs(block.x - position.x) > 3 || abs(block.z - position.z) > 3) continue
        const { x, z, gap } = separation(position, block)
        const sector = 4 + (round(atan2(-z, -x) * 4 / PI) + 8) % 8
        state[sector] = max(state[sector], 1 - gap / 1.25)
        if (gap < .16 && (!wall || gap < wall.gap)) wall = { x, z, gap, block }
    }
    let x = 0, z = 0
    for (let i = 0; i < weights.hidden.length; i++) {
        let sum = 0
        for (let j = 0; j < state.length; j++) sum += weights.hidden[i][j] * state[j]
        const activation = tanh(sum)
        x += activation * weights.output[0][i]
        z += activation * weights.output[1][i]
    }
    // A head-on approach can pin the policy against a flat face. Slide
    // around the side closest to the line of sight to the ring.
    if (wall && x * wall.x + z * wall.z < 0 && abs(z * wall.x - x * wall.z) < .35) {
        const side = (position.x - wall.block.x) * dz - (position.z - wall.block.z) * dx
        const slide = side < 0 ? -.7 : .7
        x -= wall.z * slide
        z += wall.x * slide
    }
    const gain = pace / max(1, hypot(x, z))
    return { x: x * gain, z: z * gain }
}

// Use distance travelled for forward progress, so a closed loop still gets
// somewhere and a pause stays a pause. Retain turns relative to the main
// direction of the gesture, using its widest excursion for a closed loop.
function gesture(samples: Sample[], length: number): Stroke {
    const start = samples[0], end = samples[samples.length - 1]
    const axis = distance(start, end) > .25 * length ? end :
        samples.reduce((a, b) => distance(start, a) > distance(start, b) ? a : b)
    const reach = distance(start, axis)
    const side = (p: Point) => ((axis.x - start.x) * (p.z - start.z) - (axis.z - start.z) * (p.x - start.x)) / reach
    const drift = side(end)
    const duration = end.t - start.t
    const rate = min(2.35, max(.95, duration)) / duration
    let travelled = 0
    return samples.map((p, i) => {
        if (i) travelled += distance(samples[i - 1], p)
        const progress = travelled / length
        return { progress, offset: side(p) - drift * progress, t: (p.t - start.t) * rate }
    })
}

// Anchor both the visible guide and the actual steering to the current ring.
// Narrow the gesture near walls, then try a bend around a blocking obstacle.
function route(stroke: Stroke, world: Simulation): Sample[] {
    const { position, goal } = world
    const dx = goal.x - position.x, dz = goal.z - position.z
    const span = distance(position, goal)
    if (!span) return []
    const width = max(...stroke.map(p => abs(p.offset)))
    const scale = width ? min(.8, .88 / width, .36 * span / width) : 0
    const blocks = world.blocks.filter(b => distance(position, b) < span + 3.5)
    function clear(a: Point, b: Point, length: number) {
        // Short taps can become long segments. Check between samples too.
        const steps = ceil(length / .16)
        for (let i = 1; i <= steps; i++) {
            const p = { x: a.x + (b.x - a.x) * i / steps, z: a.z + (b.z - a.z) * i / steps }
            if (blocks.some(block => separation(p, block).gap < -.001)) return false
        }
        return true
    }
    for (const [weight, bend] of [[1, 0], [.45, 0], [0, 0], [.5, .85], [.5, -.85], [.3, 1.8], [.3, -1.8]]) {
        const path: Sample[] = []
        for (const [i, { progress, offset, t }] of stroke.entries()) {
            const side = (scale * weight * offset + bend * sin(PI * progress)) / span
            const x = position.x + dx * progress - dz * side
            const z = position.z + dz * progress + dx * side
            const last = path[i - 1]
            const point = { x, z, t }
            if (last) {
                const length = distance(last, point)
                if (!clear(last, point, length)) break
                point.t = last.t + max(t - stroke[i - 1].t, length / (speed * .82))
            }
            path.push(point)
        }
        if (path.length === stroke.length) return path
    }
    return []
}

export function driver(enabled: boolean) {
    let phase: Phase = enabled ? "ready" : "off"
    const samples: Sample[] = []
    let stroke: Stroke = []
    let path: Sample[] = []
    let target: Point | null = null
    let time = 0, quiet = 0, cursor = 0, reward = 0, pace = .5
    let command = idle, decision = 0

    function reset(on = phase !== "off") {
        phase = on ? "ready" : "off"
        samples.length = 0
        stroke = []
        path = []
        target = null
        time = quiet = 0
    }
    function aim(world: Simulation, mode: "mimicking" | "seeking") {
        target = world.goal
        reward = world.reward
        path = mode === "mimicking" ? route(stroke, world) : []
        cursor = decision = time = 0
        phase = path.length ? "mimicking" : "seeking"
    }
    function drive(world: Simulation, dt: number, input: Point, touching = false): Point {
        if (phase === "off") return input
        const manual = input.x || input.z || touching || world.destination
        if (manual && phase !== "watching") {
            reset()
            phase = "watching"
        }
        time += dt
        if (phase === "watching") {
            quiet = manual ? 0 : quiet + dt
            const last = samples[samples.length - 1]
            // Actual travel also captures tap-to-move, coasting and boost.
            // Only the last few seconds stay in memory, never the agent's own run.
            if (!last || time - last.t >= .04) {
                samples.push({ ...world.position, t: time })
                while (time - quiet - samples[0].t > 4.8) samples.shift()
            }
            if (quiet < 1.35) return input
            // Keep any pauses between turns. Trim only the final wait for
            // takeover, leaving the first part of the ball's deceleration.
            const cutoff = time - quiet + .24
            while (samples.length > 1 && samples[samples.length - 1].t > cutoff) samples.pop()
            let length = 0
            for (let i = 1; i < samples.length; i++) {
                length += distance(samples[i - 1], samples[i])
            }
            if (length < .24) { reset(); return input }
            pace = min(.68, max(.31, .65 * length / (speed * (samples[samples.length - 1].t - samples[0].t))))
            stroke = gesture(samples, length)
            samples.length = 0
            aim(world, "mimicking")
        } else if (phase === "seeking") {
            if (world.reward >= reward + 2 || time > 5 || (world.still > 1.3 && time > .8)) aim(world, "mimicking")
        } else if (phase === "mimicking") {
            // Never finish a stale gesture after a pickup or a relocated ring.
            if (world.reward !== reward || time > path[path.length - 1].t + .35) aim(world, "seeking")
            else if (world.goal !== target) aim(world, "mimicking")
        }
        if (phase === "mimicking") {
            // Look slightly ahead to compensate for the ball's rolling inertia.
            const ahead = min(time + .115, path[path.length - 1].t)
            while (cursor < path.length - 2 && path[cursor + 1].t < ahead) cursor++
            const a = path[cursor], b = path[cursor + 1]
            const u = (ahead - a.t) / (b.t - a.t)
            const x = a.x + (b.x - a.x) * u - world.position.x
            const z = a.z + (b.z - a.z) * u - world.position.z
            const gain = min(1 / (speed * .115), .94 / (hypot(x, z) || .001))
            return { x: x * gain, z: z * gain }
        }
        if (phase === "seeking") {
            if (time >= decision || target !== world.goal) {
                target = world.goal
                command = steer(world, pace)
                decision = time + .05
            }
            return command
        }
        return input
    }
    return {
        reset, drive,
        get phase() { return phase },
        get guide() { return phase === "mimicking" ? path : null },
    }
}
