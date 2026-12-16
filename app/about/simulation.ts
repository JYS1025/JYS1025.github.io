// Positions are in metres on the ground plane. Positive z faces the camera.
export type Point = { x: number, z: number }
export type Block = Point & { height: number, radius: number, round?: boolean }
export const radius = .49
export const speed = 4.8
const { abs, exp, hypot, max, min, round } = Math

// Repeat a sparse set of shapes across an open plane. Rendering and contact
// resolution use the same world coordinates, even across a tile boundary.
const spacing = 12
const shapes: Block[] = [
    { x: -2.62, z: -2.52, height: 1.36, radius: .63, round: true },
    { x: 2.9, z: -1.36, height: .86, radius: .68 },
    { x: -3.35, z: 2.34, height: .62, radius: .86 },
    { x: 3.8, z: 3.17, height: 1.02, radius: .56, round: true },
    { x: .88, z: 5.1, height: .61, radius: .8 },
    { x: -4.06, z: -5.58, height: .82, radius: .65 },
    { x: 5.26, z: -3.92, height: 1.48, radius: .52, round: true },
]

function neighbourhood(position: Point) {
    const blocks: Block[] = []
    const x0 = round(position.x / spacing), z0 = round(position.z / spacing)
    for (let i = x0 - 1; i <= x0 + 1; i++) {
        for (let j = z0 - 2; j <= z0 + 1; j++) {
            for (const shape of shapes) blocks.push({
                ...shape, x: i * spacing + shape.x, z: j * spacing + shape.z,
            })
        }
    }
    return blocks.sort((a, b) => a.z - b.z)
}

export function separation(p: Point, block: Block) {
    const r = block.radius
    let x = p.x - block.x, z = p.z - block.z
    if (!block.round) {
        x -= max(-r, min(r, x))
        z -= max(-r, min(r, z))
    }
    const length = hypot(x,z)
    return { x: x / (length || 1), z: z / (length || 1), gap: length - radius - (block.round ? r : 0) }
}

export function simulation() {
    const position = { x: 0, z: 0 }, velocity = { x: 0, z: 0 }
    const focus = { x: 0, z: 0 }
    const trail: Point[] = []
    let blocks = neighbourhood(position), tileX = 0, tileZ = 0
    let destination: Point | null = null
    let reward = 0, still = 0, goalAge = 1
    let goal = { x: -1.44, z: 1.46 }

    // Relocate a collected ring, or one left behind after a long drive.
    // Leave enough space to roll there in a straight line.
    function updateGoal(visible: (p: Point) => boolean) {
        if (goalAge > 0 && (still < .32 || visible(goal))) return
        for (let i = 0; i < 18; i++) {
            const a = (reward + i) * 2.4 + .41
            const dx = 1.88 * Math.cos(a), dz = 1.85 * Math.sin(a)
            const next = { x: position.x + dx, z: position.z + dz }
            if ((dz < 0 && abs(dx) < 1) || !visible(next)) continue
            const clear = blocks.every(b => {
                if (abs(next.x - b.x) > 3.5 || abs(next.z - b.z) > 3.5) return true
                if (abs(next.x - b.x) < b.radius + .4 && b.z > next.z && b.z - next.z < 2 * b.height) return false
                if (separation(next, b).gap < .12) return false
                for (const t of [.25, .5, .75]) {
                    if (separation({ x: position.x + t * dx, z: position.z + t * dz }, b).gap < 0) return false
                }
                return true
            })
            if (!clear) continue
            goal = next
            goalAge = .001
            return
        }
    }
    function step(dt: number, input: Point, boost: boolean) {
        const maxSpeed = speed * (boost ? 1.65 : 1)
        let vx = input.x * maxSpeed, vz = input.z * maxSpeed
        if (vx || vz) destination = null
        if (destination) {
            const dx = destination.x - position.x, dz = destination.z - position.z
            const d = hypot(dx, dz)
            const gain = min(5.5, maxSpeed / max(.001, d))
            vx = dx * gain
            vz = dz * gain
            if (d < .014) destination = null
        }
        const response = 1 - exp(-dt * (destination ? 19 : vx || vz ? 12 : 9))
        velocity.x += (vx - velocity.x) * response
        velocity.z += (vz - velocity.z) * response
        if (!vx && !vz && hypot(velocity.x, velocity.z) < .008) velocity.x = velocity.z = 0
        position.x += velocity.x * dt
        position.z += velocity.z * dt

        if (round(position.x / spacing) !== tileX || round(position.z / spacing) !== tileZ) {
            tileX = round(position.x / spacing)
            tileZ = round(position.z / spacing)
            blocks = neighbourhood(position)
        }
        for (const b of blocks) {
            if (abs(b.x - position.x) > b.radius + radius || abs(b.z - position.z) > b.radius + radius) continue
            const { x, z, gap } = separation(position, b)
            if (gap >= 0) continue
            // Cancel only the velocity into a surface. Tangential motion survives.
            position.x -= gap * x
            position.z -= gap * z
            const normal = min(0, velocity.x * x + velocity.z * z)
            velocity.x -= normal * x
            velocity.z -= normal * z
            destination = null
        }
        if (goalAge > 0 && hypot(position.x - goal.x, position.z - goal.z) < .56) {
            reward++
            goalAge = 0
        }
        const last = trail[trail.length - 1]
        if (!last || hypot(position.x - last.x, position.z - last.z) > .08) {
            trail.push({ ...position })
            if (trail.length > 145) trail.shift()
        }
        still = hypot(velocity.x, velocity.z) < .05 ? still + dt : 0
    }

    return {
        position, velocity, focus, trail,
        get blocks() { return blocks },
        get destination() { return destination },
        get goal() { return goal },
        get goalOpacity() { return min(1, goalAge / .32) },
        get reward() { return reward },
        get still() { return still },
        updateGoal,
        go(point: Point | null) { destination = point },
        stop() {
            destination = null
            velocity.x = velocity.z = 0
        },
        advance(dt: number, input: Point, boost: boolean, cameraLag: number) {
            // Short substeps keep collision response independent of display refresh.
            const n = max(1, Math.ceil(dt * 120))
            for (let i = 0; i < n; i++) step(dt / n, input, boost)
            if (goalAge > 0) goalAge += dt
            const follow = 1 - exp(-dt * 5.5)
            for (const axis of ["x", "z"] as const) {
                const gap = position[axis] - focus[axis]
                const slack = min(cameraLag * .32, .62)
                const excess = max(0, abs(gap) - slack)
                const delta = excess < .0005 ? excess : excess * follow
                focus[axis] += Math.sign(gap) * max(delta, abs(gap) - cameraLag)
            }
        },
    }
}

export type Simulation = ReturnType<typeof simulation>
