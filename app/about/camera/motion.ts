import { at, joint, multiply, pose, roll, rx, ry, rz, type Aim } from "../robot/geometry"
import { radius } from "./model"

const { atan2, cos, exp, hypot, sin } = Math
const depth = (x: number) => .24 - .29 * x * x - .15 * x
export const tilt = .16
export const sceneHeight = 4.14

const size = .71
const headScale = [size, 0, 0, 0, 0, size, 0, 0, 0, 0, size, 0, 0, 0, 0, 1]

export function movement() {
    const yaw = joint(-.38, 15), pitch = joint(-.08, 17)
    const bank = joint(0, 8), focus = joint(0, 9)
    let phase = 0, time = 0, x = 0
    let rotation = pose(rz(.11), rx(-.18), ry(.16))

    return (dt: number, cursor: Aim | null) => {
        time += dt
        const aim = focus(cursor ? exp(-1.65 * hypot(cursor.x - x / sceneHeight, cursor.y)) : 0, dt)
        phase += dt * (.81 - .47 * aim) * (1 + .12 * sin(1.63 * time))
        const previous = x
        x = -.91 * sin(phase)
        rotation = roll(rotation, x - previous, depth(x) - depth(previous), radius)
        const speed = dt ? (x - previous) / dt : 0
        const lean = bank(.082 * x - .096 * speed, dt)

        // Aim from the moving camera pivot rather than from the page center.
        const floor = pose(rx(tilt), at(x, -1.63, depth(x)))
        const center = multiply(floor, at(0, radius, 0))
        const mount = pose(center, rz(lean), at(0, radius, 0))
        const headX = mount[12] / (sceneHeight * (1 - .092 * mount[14]))
        const pan = yaw(cursor ? .76 * atan2(cursor.x - headX, .72)
            : -.22 - .47 * cos(phase + .33) + .08 * sin(1.7 * time), dt)
        const tip = pitch(cursor ? .58 * atan2(cursor.y, .96) - tilt
            : -.095 + .082 * sin(1.4 * time), dt)
        const cock = -.42 * lean + .056 * sin(time * 1.24) + .105 * aim
        const head = pose(mount, at(0, .14 + .09 * Math.abs(tip) + .015 * sin(time * 2.7), 0),
            ry(pan), rz(cock), rx(tip), headScale, at(0, .805, 0))
        const blink = exp(-Math.pow(((time + 2.1) % 7.6 - 3.8) / .085, 2))
        return {
            floor, head, aim, blink,
            roller: multiply(center, rotation),
            shoe: multiply(mount, ry(pan * .64)),
            shutter: pose(head, at(-.636, .891 - .05 * blink, .079), rx(-Math.PI / 2)),
            tube: pose(head, at(-.131, -.018, .805 + .095 * aim - .048 * blink), rz(-.35 * aim)),
        }
    }
}
