import { at, joint, multiply, pose, roll, rx, ry, rz, type Aim } from "./geometry"

const { atan2, cos, exp, hypot, sin } = Math
export const sceneHeight = 3.66
export const tilt = .145

// The playground supplies cumulative ground travel in sphere radii. The stage
// can sample it at its own frame rate without dropping rotations.
export type Drive = {
    blend: number
    tilt: number
    travel: { x: number, z: number }
    aim: Aim
    velocity: { x: number, z: number }
    still: number
}

export function contactOffset(angle: number) {
    return 1.56 * cos(angle) / (1 + 1.56 * sin(angle) * .092)
}

// The two meshes share a pivot at the centre of the unit sphere. The dome
// slides around this point independently, so its rim stays against the shell.
export function movement(enter = true) {
    const yaw = joint(-.44, 16), pitch = joint(.085, 14)
    const bank = joint(.04, 9), nod = joint(0, 10), focus = joint(0, 8)
    const startX = enter ? .9 : 0
    let phase = 0, time = 0, x = startX, z = 0
    let rotation = pose(ry(.26), rx(-.28), rz(-.49))

    let previous: Drive["travel"] | undefined
    let facing = -.44, heading: number | null = null
    return (dt: number, cursor: Aim | null, drive?: Drive | null) => {
        time += dt
        const blend = drive?.blend ?? 0
        const angle = drive?.tilt ?? tilt
        const attention = focus(cursor ? exp(-2 * hypot(cursor.x - x / sceneHeight, cursor.y)) : 0, dt)
        // Roll in, then weave in a shallow loop. Slow down to inspect a nearby pointer.
        phase += dt * (1 - blend) * (.79 - .43 * attention) * (1 + .17 * sin(time * 1.31))
        const prevX = x, prevZ = z
        x = (1 - blend) * (startX * exp(-3.4 * time) - .87 * sin(phase))
        z = (1 - blend) * (.24 * sin(2 * phase) + .10 * sin(.5 * phase))
        const dx = drive && previous ? drive.travel.x - previous.x : 0
        const dz = drive && previous ? drive.travel.z - previous.z : 0
        previous = drive?.travel
        rotation = roll(rotation, x - prevX + dx, z - prevZ + dz, 1)
        const floor = pose(rx(angle), at(x, -1.56, z))
        const center = pose(floor, at(0, 1, 0))

        // The pointer lives in screen space. Measure from the moving dome,
        // keeping the optical axis forward enough to see the eye at both edges.
        const headX = center[12] / (sceneHeight * (1 - center[14] * .092))
        const aim = drive?.aim ?? cursor
        const look = aim ? .77 * atan2(aim.x - headX, .46)
            : -.23 - .43 * cos(phase + .17) + .09 * sin(2.1 * time)
        if (!drive || drive.still > .8 || blend < .3) heading = null
        else if (hypot(drive.velocity.x, drive.velocity.z) > .06) {
            heading = atan2(drive.velocity.x, drive.velocity.z)
        }
        // Take the short arc when reversing or crossing the ±π seam.
        const delta = (heading ?? look) - facing
        const turn = atan2(sin(delta), cos(delta))
        const limit = !drive ? Math.PI : heading === null ? .45 : 1.17
        facing = yaw(facing + Math.max(-limit, Math.min(turn, limit)), dt)
        const tip = pitch(aim ? .1 + .24 * atan2(aim.y, .58)
            : .085 + .059 * sin(time * 1.55), dt)
        const speed = dt ? (x - prevX) / dt + 1.5 * Math.tanh(dx / dt * .13) : 0
        const gaze = drive ? sin(facing) : atan2(sin(facing), cos(facing))
        const lean = bank(-.1 * speed - .077 * gaze + .038 * sin(time * 1.76), dt)
        const forward = nod(.105 * (drive?.velocity.z ?? 0), dt)
        return {
            floor, tilt: angle,
            body: multiply(center, rotation),
            head: pose(center, rz(lean), rx(forward), ry(facing), rx(tip)),
        }
    }
}
