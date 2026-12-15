// A small low-poly aircraft shared by the orbit and the rear-view flight camera.
// Coordinates are right, forward, up. Each frame projects the same solid mesh.
type Point = [number, number, number]
type Face = { corners: Point[], color: string }
const faces: Face[] = []
function span(side: number, y: number, z: number, length: number, chord: number) {
    const tip = side * length
    const surface: Point[] = [
        [0, y, z], [tip, y - chord * .55, z + length * .06],
        [tip, y - chord * .9, z + length * .06], [0, y - chord, z],
    ]
    faces.push({ corners: surface, color: side > 0 ? "#eeede9" : "#dbd9d4" })
    faces.push({ corners: [surface[2], surface[3], [0, y - chord, z - .015], [tip, y - chord * .9, z + length * .03]], color: "#aba9a4" })
}
for (const side of [-1, 1]) {
    span(side, .14, -.012, .5, .155)
    span(side, -.295, .027, .18, .08)
    faces.push({ corners: [[side * .01, -.25, .02], [0, -.37, .165], [0, -.415, .165], [side * .01, -.405, .012]], color: side === 1 ? "#aba9a5" : "#dbd9d4" })
}
const rings = [[-.414,.009],[-.31,.028],[-.12,.061],[.23,.067],[.32,.055],[.38,.028],[.4,0]]
function hull(ring: number, segment: number): Point {
    const [forward, radius] = rings[ring]
    const angle = Math.PI * segment / 6
    return [radius * Math.cos(angle), forward, radius * Math.sin(angle)]
}
for (let i = 1; i < rings.length; i++) {
    for (let j = 0; j < 12; j++) {
        const angle = Math.PI * (j + .5) / 6
        const light = 193 + Math.round(39 * Math.sin(angle) - 13 * Math.cos(angle))
        faces.push({ corners: [hull(i-1,j),hull(i-1,j+1),hull(i,j+1),hull(i,j)], color: `rgb(${light+3},${light+2},${light-1})` })
    }
}

export function airplane(ctx: CanvasRenderingContext2D, width: number, right: Point, forward: Point, up: Point, shadow = false) {
    const layers = faces.map(({corners, color}) => {
        let depth = 0
        const points = corners.map(([x,y,z]) => {
            depth += x * right[2] + y * forward[2] + z * up[2]
            return [(x * right[0] + y * forward[0] + z * up[0]) * width,
                (x * right[1] + y * forward[1] + z * up[1]) * width]
        })
        return { depth: depth / points.length, points, color }
    })
    layers.sort((a,b) => a.depth - b.depth)
    ctx.lineWidth = .6
    ctx.lineJoin = "round"
    // A single silhouette avoids applying a blur per facet for the cast shadow.
    if (shadow) {
        ctx.fillStyle = "#4b4036"
        ctx.beginPath()
    }
    for (const {points, color} of layers) {
        if (!shadow) {
            ctx.fillStyle = ctx.strokeStyle = color
            ctx.beginPath()
        }
        ctx.moveTo(points[0][0],points[0][1])
        for (const [x,y] of points) ctx.lineTo(x,y)
        ctx.closePath()
        if (!shadow) {
            ctx.fill()
            ctx.stroke()
        }
    }
    if (shadow) ctx.fill()
}

export function orbit(ctx: CanvasRenderingContext2D, radius: number, time: number) {
    const phase = time * .88 + 2.55
    const c = Math.cos(phase), s = Math.sin(phase)
    const tilt = .61 + .2 * Math.sin(time * .17)
    const depth = Math.sqrt(1 - tilt ** 2)
    const distance = s * depth
    const x = c * 1.18 * radius, y = s * tilt * 1.18 * radius
    const width = radius * (.36 + distance * .066)
    const right: Point = [0, depth, -tilt]
    const forward: Point = [-s, c * tilt, c * depth]
    const up: Point = [c, s * tilt, distance]
    ctx.save()
    ctx.translate(ctx.canvas.width / 2, ctx.canvas.height / 2)
    ctx.rotate(.61 + time * .12)
    if (distance < 0) {
        ctx.beginPath()
        ctx.rect(-radius*2,-radius*2,radius*4,radius*4)
        ctx.arc(0,0,radius,0,Math.PI*2)
        ctx.clip("evenodd")
    } else if (distance > .35) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(0,0,radius,0,Math.PI*2)
        ctx.clip()
        ctx.translate(x * .96 + width * .12, y * .95 + width * .14)
        ctx.filter = `blur(${Math.max(1,radius*.012)}px)`
        ctx.globalAlpha = .10
        airplane(ctx, width, right, forward, up, true)
        ctx.restore()
    }
    ctx.translate(x,y)
    ctx.filter = distance < 0 ? "brightness(.85)" : "brightness(1.08)"
    airplane(ctx, width, right, forward, up)
    ctx.restore()
}
