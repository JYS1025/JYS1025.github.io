import { at, point, pose, rx, ry, rz, type Matrix, type Mesh } from "../robot/geometry"

const { sin, cos, min, max, PI } = Math
const TAU = 2 * PI
export const radius = .912

export function buildCamera() {
    let vertices: number[], indices: number[]

    function part(build: () => void): Mesh {
        vertices = []
        indices = []
        build()
        return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices), transform: at() }
    }
    // Eight floats per vertex. The last two store material and occlusion, or film UVs.
    function vert(m: Matrix, x: number, y: number, z: number, nx: number, ny: number, nz: number, mat: number, ao = 1) {
        vertices.push(...point(m, x, y, z), ...point(m, nx, ny, nz, 0), mat, ao)
        return vertices.length / 8 - 1
    }

    function seam(first: number, next: number, n: number) {
        for (let i = 0; i < n; i++) {
            const j = (i + 1) % n
            indices.push(first + i, first + j, next + j, first + i, next + j, next + i)
        }
    }

    function fan(center: number, ring: number, n: number) {
        for (let i = 0; i < n; i++)
            indices.push(center, ring + i, ring + (i + 1) % n)
    }

    function box(m: Matrix, w: number, h: number, d: number, r: number, b: number, mat: number, ao = 1, steps = 6) {
        const count = 4 * (steps + 1), start = vertices.length / 8
        const ends = max(2, Math.round(steps * .65))
        for (let k = 0; k < (ends + 1) * 2; k++) {
            const front = k > ends ? 1 : -1
            const phi = (k % (ends + 1) / ends - (front === -1 ? 1 : 0)) * PI / 2
            const u = cos(phi), v = sin(phi), R = max(.0001, r - b + b * u), z = front * (d / 2 - b) + b * v
            for (let j = 0; j < 4; j++) {
                const cx = (j === 0 || j === 3 ? 1 : -1) * (w / 2 - r)
                const cy = (j < 2 ? 1 : -1) * (h / 2 - r)
                for (let i = 0; i <= steps; i++) {
                    const ang = (j + i / steps) * PI / 2
                    vert(m, cx + R * cos(ang), cy + R * sin(ang), z, cos(ang) * u, sin(ang) * u, v, mat, ao)
                }
            }
            if (k)
                seam(start + (k - 1) * count, start + k * count, count)
        }
        fan(vert(m, 0, 0, -d / 2, 0, 0, -1, mat, ao), start, count)
        fan(vert(m, 0, 0, d / 2, 0, 0, 1, mat, ao), start + count * (ends * 2 + 1), count)
    }

    function turn(m: Matrix, profile: number[][], mat: number, n = 56, cap = true) {
        const start = vertices.length / 8
        for (let k = 0; k < profile.length; k++) {
            const [r, z, ang, ao = 1] = profile[k]
            for (let i = 0; i < n; i++) {
                const x = cos(TAU * i / n), y = sin(TAU * i / n)
                vert(m, r * x, r * y, z, cos(ang) * x, cos(ang) * y, sin(ang), mat, ao)
            }
            if (k)
                seam(start + (k - 1) * n, start + k * n, n)
        }
        if (cap) {
            fan(vert(m, 0, 0, profile[0][1], 0, 0, -1, mat), start, n)
            fan(vert(m, 0, 0, profile[profile.length - 1][1], 0, 0, 1, mat), start + n * (profile.length - 1), n)
        }
    }

    function drum(m: Matrix, r: number, d: number, mat: number, b = .012, n = 48) {
        b = min(b, r * .98, d * .49)
        const profile = []
        for (const side of [-1, 1])
            for (let i = 0; i <= 3; i++) {
                const angle = (i / 3 - (side < 0 ? 1 : 0)) * PI * .5
                profile.push([r - b + b * cos(angle), side * (d * .5 - b) + b * sin(angle), angle])
            }
        turn(m, profile, mat, n)
    }

    function bead(m: Matrix, r: number, b: number, mat: number, n = 64) {
        const profile = []
        for (let i = 0; i <= 8; i++) {
            const a = i * TAU / 8
            profile.push([r + b * cos(a), b * sin(a), a])
        }
        turn(m, profile, mat, n, false)
    }

    function block(m: Matrix, w: number, h: number, d: number, mat: number) {
        for (let a = 0; a < 3; a++) {
            const b = (a + 1) % 3, c = (a + 2) % 3
            for (const s of [-1, 1]) {
                const start = vertices.length / 8, n = [0, 0, 0]
                n[a] = s
                for (let v = 0; v < 4; v++) {
                    const p = [w / 2, h / 2, d / 2]
                    p[a] *= s
                    p[b] *= (v === 0 || v === 3 ? -1 : 1)
                    p[c] *= (v < 2 ? -1 : 1)
                    vert(m, p[0], p[1], p[2], n[0], n[1], n[2], mat)
                }
                indices.push(start, start + 1, start + 2, start + 2, start + 3, start)
            }
        }
    }

    function flutes(m: Matrix, r: number, z: number, n: number, w: number, d: number, h: number, mat: number) {
        for (let j = 0; j < n; j++)
            block(pose(m, rz(j * TAU / n), at(r, 0, z)), h, w, d, mat)
    }

    const porcelain = 0, alloy = 1, onyx = 2, orange = 4, iris = 5, glass = 6, chrome = 7, signal = 8, shell = 9, graphite = 10, smoke = 11
    const top = (x: number, y: number, z: number) => pose(at(x, y, z), rx(-PI / 2))
    const side = (s: number, x: number, y: number, z: number) => pose(at(s * x, y, z), ry(s * PI / 2))
    // A single continuous sphere. The longitude seam has independent UVs.
    const roller = part(() => {
        const rows = 64, cols = 128, m = at()
        for (let j = 0; j <= rows; j++) {
            const v = j / rows, b = PI * (.5 - v)
            const nx = cos(b), ny = sin(b)
            for (let k = 0; k <= cols; k++) {
                const u = k / cols, a = (u - .5) * TAU
                const x = nx * sin(a), z = nx * cos(a)
                vert(m, radius * x, radius * ny, radius * z, x, ny, z, 12 + u, v)
                if (k && j) {
                    const q = j * (cols + 1) + k
                    indices.push(q - cols - 2, q - 1, q, q, q - cols - 1, q - cols - 2)
                }
            }
        }
    })
    // A curved magnetic shoe, a bearing and a pivot for the stabilised camera.
    const shoe = part(() => {
        turn(top(0, 0, 0), [[.398, -.097, -.54], [.414, -.082, .1], [.411, -.071, .25], [.375, -.012, .5], [.34, .008, 1.3]], graphite, 72)
        bead(top(0, -.058, 0), .401, .011, alloy, 72)
        drum(top(0, .009, 0), .349, .053, chrome, .016, 64)
        drum(top(0, .05, 0), .322, .051, onyx, .011, 64)
        flutes(top(0, .05, 0), .321, .002, 60, .014, .033, .011, graphite)
        drum(top(0, .082, 0), .297, .035, alloy, .012, 64)
        drum(top(0, .111, 0), .25, .059, graphite, .015)
        box(at(0, .146, 0), .68, .13, .5, .064, .06, onyx, .94, 5)
        for (const s of [-1, 1]) {
            drum(side(s, .341, .13, 0), .077, .032, chrome, .012, 26)
            drum(side(s, .357, .13, 0), .045, .014, graphite, .006, 20)
        }
    })

    const head = part(() => {
        box(at(0, 0, -.15), 2.351, 1.57, 1.007, .47, .254, alloy, 1, 10)
        box(at(0, 0, -.137), 2.369, 1.59, .938, .474, .211, shell, .97, 10)
        box(at(0, 0, -.194), 2.372, 1.594, .038, .473, .012, graphite, .85, 9)
        box(at(0, 0, .217), 2.4, 1.62, .8, .488, .266, shell, 1, 12)
        box(at(0, 0, -.646), 1.574, 1.006, .057, .197, .023, graphite, .8)
        box(at(0, 0, -.672), 1.48, .922, .038, .167, .017, smoke)
        for (const s of [-1, 1]) {
            drum(side(s, 1.193, .109, .079), .161, .031, alloy, .011, 40)
            drum(side(s, 1.212, .109, .079), .127, .015, onyx, .007, 36)
            drum(side(s, 1.223, .109, .079), .09, .017, chrome, .007, 36)
            block(side(s, 1.234, .109, .079), .092, .017, .005, graphite)
            for (let j = -1; j <= 1; j++)
                box(side(s, 1.197, -.194 + j * .057, .08), .226, .023, .016, .011, .007, graphite, .88, 3)
        }
        const wheel = top(.636, .84, -.038)
        drum(wheel, .199, .099, graphite, .02)
        drum(wheel, .176, .11, chrome, .01)
        flutes(wheel, .178, 0, 30, .015, .08, .012, alloy)
        drum(top(.636, .903, -.038), .11, .019, porcelain, .008)
        block(at(.636, .916, .018), .013, .004, .068, orange)
        drum(top(-.636, .81, .079), .208, .064, graphite, .023, 48)
        drum(top(-.636, .842, .079), .187, .04, chrome, .012)
        box(at(.752, .328, .614), .33, .201, .059, .084, .026, alloy, 1, 6)
        box(at(.752, .328, .64), .297, .164, .032, .069, .013, onyx, 1, 6)
        drum(at(.793, .328, .657), .068, .018, smoke, .008, 28)
        drum(at(.793, .328, .67), .041, .009, chrome, .004, 20)
        drum(at(.793, .328, .676), .032, .012, smoke, .005, 20)
        drum(at(.677, .333, .661), .025, .011, signal, .005, 20)
        for (let j = -1; j <= 1; j++)
            drum(at(.741 + .065 * j, .1, .617), .014, .009, onyx, .003, 12)
        // A tiny, engraved YJ mark
        const mark = (x: number, y: number, l: number, t = 0) => block(pose(at(.764 + x, -.338 + y, .618), rz(t)), .019, l, .004, graphite)
        mark(-.086, .034, .076, .54)
        mark(-.049, .034, .076, -.54)
        mark(-.067, -.026, .075)
        mark(.026, .016, .113)
        mark(-.004, -.052, .058, PI / 2)
        mark(-.033, -.036, .031)
        drum(at(-.131, -.018, .606), .715, .084, alloy, .041, 80)
        drum(at(-.131, -.018, .652), .682, .065, onyx, .026, 80)
        drum(at(-.131, -.018, .687), .666, .039, orange, .013, 80)
        drum(at(-.131, -.018, .732), .647, .074, graphite, .014, 80)
        drum(at(-.131, -.018, .8), .613, .093, alloy, .018, 72)
    })

    const shutter = part(() => { drum(at(), .153, .097, orange, .03); bead(at(0, 0, .043), .108, .006, orange, 36); })

    const tube = part(() => {
        drum(at(0, 0, .046), .598, .266, onyx, .028, 86)
        drum(at(0, 0, .137), .614, .163, graphite, .016, 80)
        flutes(at(), .613, .126, 90, .019, .12, .014, onyx)
        drum(at(0, 0, .232), .607, .055, chrome, .014, 84)
        drum(at(0, 0, .276), .595, .069, onyx, .016, 84)
        for (let j = 0; j < 48; j++) {
            const a = j * TAU / 48
            block(pose(rz(a), at(.544, 0, .311)), j % 4 === 0 ? .045 : .019, j === 12 ? .023 : .009, .003, j === 12 ? orange : alloy)
        }
        bead(at(0, 0, .308), .58, .009, alloy, 84)
        bead(at(0, 0, .311), .498, .011, graphite, 80)
        drum(at(0, 0, .317), .477, .026, iris, .01, 84)
        bead(at(0, 0, .331), .46, .009, onyx, 82)
        bead(at(0, 0, .331), .433, .006, graphite, 82)
        const curve = []
        for (let i = 0; i <= 13; i++) {
            const a = .001 + i * .63 / 13
            curve.push([.705 * sin(a), .338 + .705 * (cos(a) - cos(.631)), PI / 2 - a])
        }
        turn(at(), curve, glass, 88, false)
    })
    return { roller, shoe, head, tube, shutter }
}
export type Camera = ReturnType<typeof buildCamera>
