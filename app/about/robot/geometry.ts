const { cos, sin, exp, hypot } = Math

export type Matrix = number[]
export type Mesh = {
    vertices: Float32Array
    indices: Uint16Array
    transform: Matrix
}
// Column-major rigid transforms. All robot parts are built in local coordinates.
export const at = (x = 0, y = 0, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]
export const rx = (t: number) => [1, 0, 0, 0, 0, cos(t), sin(t), 0, 0, -sin(t), cos(t), 0, 0, 0, 0, 1]
export const ry = (t: number) => [cos(t), 0, -sin(t), 0, 0, 1, 0, 0, sin(t), 0, cos(t), 0, 0, 0, 0, 1]
export const rz = (t: number) => [cos(t), sin(t), 0, 0, -sin(t), cos(t), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]

export function multiply(a: Matrix, b: Matrix) {
    const m: number[] = []
    for (let j = 0; j < 16; j += 4)
        for (let i = 0; i < 4; i++) {
            m.push(a[i] * b[j] + a[4 + i] * b[j + 1] + a[8 + i] * b[j + 2] + a[12 + i] * b[j + 3])
        }
    return m
}
export const pose = (...m: Matrix[]) => m.reduce(multiply)

export function point(m: Matrix, x: number, y: number, z: number, d = 1): [number, number, number] {
    return [m[0] * x + m[4] * y + m[8] * z + m[12] * d, m[1] * x + m[5] * y + m[9] * z + m[13] * d, m[2] * x + m[6] * y + m[10] * z + m[14] * d]
}

export type Aim = { x: number, y: number }

// No slip at the contact point. Rotate about (0, 1, 0) × (dx, 0, dz).
export function roll(orientation: Matrix, dx: number, dz: number, radius: number) {
    const distance = hypot(dx, dz)
    if (distance < 1e-9) return orientation
    const x = dz / distance, z = -dx / distance
    const c = cos(distance / radius), s = sin(distance / radius), k = 1 - c
    return multiply([
        c + x * x * k, z * s, x * z * k, 0,
        -z * s, c, x * s, 0,
        x * z * k, -x * s, c + z * z * k, 0,
        0, 0, 0, 1,
    ], orientation)
}

// Critical damping keeps a quick change of direction smooth even at low FPS.
export function joint(value: number, rate: number) {
    let speed = 0
    return (target: number, dt: number) => {
        const offset = value - target
        const travel = (speed + rate * offset) * dt
        const decay = exp(-rate * dt)
        speed = (speed - rate * travel) * decay
        value = target + (offset + travel) * decay
        return value
    }
}
