import { radius, type Block, type Point, type Simulation } from "./simulation"

const { asin, ceil, cos, floor, max, min, PI, sin } = Math
const distance = 10.8

// One perspective camera for the floor, obstacles, robot and pointer.
export function camera(width: number, height: number, focus: Point, zoom: number) {
    const unit = min(height * .135, width * .193) * zoom
    const down = min(.61, max(.415, .058 * height / unit))
    const forward = Math.sqrt(1 - down * down)
    const center = width / 2, base = height * .603
    function project(x: number, z: number, y = 0) {
        const depth = z - focus.z
        const scale = unit * distance / (distance - depth * forward - y * down)
        return { x: center + (x - focus.x) * scale, y: base + (depth * down - y * forward) * scale, scale }
    }
    function unproject(x: number, y: number) {
        const depth = (y - base) / max(.001, down * unit + (y - base) * forward / distance)
        const z = focus.z + max(-12, depth)
        return { x: focus.x + (x - center) / project(focus.x, z).scale, z }
    }
    function visible(p: Point) {
        if (p.z > focus.z + 6) return false
        const { x, y, scale } = project(p.x, p.z)
        return x > scale * .45 && x < width - scale * .45 && y > height * .24 && y < height * .81
    }
    return { project, unproject, visible, width, height, unit, focus, tilt: asin(down) }
}

type View = ReturnType<typeof camera>
type Pixel = { x: number, y: number }
type Brush = CanvasRenderingContext2D

function layer(stage: HTMLElement, name: string, width: number, height: number) {
    const el = stage.querySelector<HTMLCanvasElement>(name)!
    const ratio = min(devicePixelRatio, 1.65, Math.sqrt(5_000_000 / (width * height)))
    el.width = Math.round(width * ratio)
    el.height = Math.round(height * ratio)
    const ctx = el.getContext("2d")!
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    return ctx
}

function path(ctx: Brush, points: Pixel[]) {
    ctx.beginPath()
    for (const p of points) ctx.lineTo(p.x, p.y)
}
function oval(ctx: Brush, view: View, point: Point, r: number, lift = 0) {
    const edge = []
    for (let i = 0; i <= 64; i++) {
        const t = i * PI / 32
        edge.push(view.project(point.x + r * cos(t), point.z + r * sin(t), lift))
    }
    path(ctx, edge)
    ctx.closePath()
}

function floorGrid(ctx: Brush, view: View) {
    const { width, height, project, unit, focus } = view
    const fade = ctx.createLinearGradient(0, height * .14, 0, height)
    fade.addColorStop(0, "rgba(81,81,81,0)")
    fade.addColorStop(.45, "rgba(81,81,81,.17)")
    fade.addColorStop(.82, "rgba(81,81,81,.21)")
    fade.addColorStop(1, "rgba(81,81,81,.05)")
    ctx.strokeStyle = fade
    ctx.lineWidth = .85
    const extent = ceil(1.7 * width / unit) + 1
    const ox = floor(focus.x), oz = floor(focus.z)
    ctx.beginPath()
    for (let x = ox - extent; x <= ox + extent; x++) {
        const a = project(x, focus.z - 27), b = project(x, focus.z + 8)
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
    }
    for (let z = oz - 26; z <= oz + 8; z++) {
        const y = project(ox, z).y
        ctx.moveTo(0, y)
        ctx.lineTo(width, y)
    }
    ctx.stroke()
}

function shadow(ctx: Brush, view: View, block: Block) {
    const p = view.project(block.x, block.z)
    const size = p.scale * block.radius / .47
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.scale(size, size * sin(view.tilt))
    ctx.rotate(-.28)
    for (const [offset, spread, opacity] of [[.27, 1.32, .18], [0, .75, .4]]) {
        const shade = ctx.createRadialGradient(offset, 0, .24, offset, 0, spread)
        shade.addColorStop(0, `rgba(45,42,37,${opacity})`)
        shade.addColorStop(1, "rgba(45,42,37,0)")
        ctx.fillStyle = shade
        ctx.fillRect(-1.5, -1.5, 3.2, 3)
    }
    ctx.restore()
}

// Lit faces, contact shadows and depth sorting keep the agent on the same
// ground plane as the small plinths, including when it passes behind one.
function obstacle(ctx: Brush, view: View, block: Block) {
    const { x, z, height: h } = block
    const p = view.project, r = block.radius
    const origin = p(x, z)
    const gradient = ctx.createLinearGradient(origin.x - r*origin.scale, 0, origin.x + r*origin.scale, 0)
    const front = ctx.createLinearGradient(0, p(x,z,h).y, 0, p(x,z+r).y)
    front.addColorStop(0, "#e8e7e5")
    front.addColorStop(1, "#c9c8c6")
    if (block.round) {
        gradient.addColorStop(0, "#f6f5f2")
        gradient.addColorStop(.16, "#ededec")
        gradient.addColorStop(.53, "#d3d3d2")
        gradient.addColorStop(.88, "#b4b4b3")
        gradient.addColorStop(1, "#c8c8c7")
        ctx.fillStyle = gradient
        const edge = []
        // Follow the two tangents from the camera around the near semicircle.
        const angle = Math.atan2(x - view.focus.x, distance * cos(view.tilt) - (z - view.focus.z))
        for (let i = 0; i <= 32; i++) {
            const a = i * PI / 32 + angle
            edge.push(p(x + r * cos(a), z + r * sin(a)))
        }
        path(ctx, [p(x+r*cos(angle), z+r*sin(angle), h), ...edge, p(x-r*cos(angle), z-r*sin(angle), h)])
        ctx.fill()
        oval(ctx, view, block, r, h)
    } else {
        const side = x < view.focus.x ? x + r : x - r
        ctx.fillStyle = x < view.focus.x ? "#b9bab9" : "#eeedeb"
        path(ctx, [p(side,z-r), p(side,z+r), p(side,z+r,h), p(side,z-r,h)])
        ctx.fill()
        ctx.fillStyle = front
        path(ctx, [p(x-r,z+r), p(x+r,z+r), p(x+r,z+r,h), p(x-r,z+r,h)])
        ctx.fill()
        path(ctx, [p(x-r,z+r,h), p(x+r,z+r,h), p(x+r,z-r,h), p(x-r,z-r,h)])
        ctx.closePath()
    }
    ctx.fillStyle = "#fff"
    ctx.fill()
    ctx.lineWidth = .7
    ctx.strokeStyle = "#23222214"
    ctx.stroke()
}

function marks(ctx: Brush, view: View, world: Simulation, trace: boolean, guide: Point[] | null) {
    if (guide && guide.length > 1) {
        ctx.save()
        ctx.lineCap = ctx.lineJoin = "round"
        ctx.strokeStyle = "#59493466"
        ctx.lineWidth = 1.65
        ctx.setLineDash([1, 5])
        path(ctx, guide.map(p => view.project(p.x, p.z)))
        ctx.stroke()
        ctx.restore()
    }
    if (trace && world.trail.length > 1) {
        ctx.strokeStyle = "#eb8526a8"
        ctx.lineWidth = 1.8
        ctx.lineCap = "round"
        ctx.setLineDash([2, 7])
        path(ctx, world.trail.filter(p => p.z < view.focus.z + 8).map(p => view.project(p.x, p.z)))
        ctx.stroke()
        ctx.setLineDash([])
    }
    if (world.goal.z < view.focus.z + 8 && world.goalOpacity) {
        ctx.globalAlpha = world.goalOpacity
        oval(ctx, view, world.goal, .52)
        ctx.fillStyle = "#f4862324"
        ctx.fill()
        ctx.strokeStyle = "#ed8424"
        ctx.lineWidth = max(2, view.unit * .028)
        ctx.stroke()
        oval(ctx, view, world.goal, .19)
        ctx.fillStyle = "#ee8522"
        ctx.fill()
        ctx.globalAlpha = 1
    }
    if (world.destination) {
        oval(ctx, view, world.destination, .21)
        ctx.strokeStyle = "#999"
        ctx.lineWidth = 1.5
        ctx.stroke()
    }
}

export function arena(stage: HTMLElement) {
    const width = window.innerWidth, height = window.innerHeight
    const back = layer(stage, ".play-ground", width, height)
    const front = layer(stage, ".play-front", width, height)
    let last = ""
    return {
        width, height,
        draw(view: View, world: Simulation, trace: boolean, guide: Point[] | null) {
            const { position, focus, destination: dest } = world
            const key = [position.x, position.z, focus.x, focus.z, dest?.x, dest?.z,
                world.goal.x, world.goal.z, world.goalOpacity, trace, !!guide, view.unit].join()
            if (key === last) return
            last = key
            back.clearRect(0, 0, width, height)
            front.clearRect(0, 0, width, height)
            floorGrid(back, view)
            marks(back, view, world, trace, guide)
            const visible = world.blocks.filter(block => {
                const depth = block.z - focus.z
                if (depth > 7 || depth < -16) return false
                const p = view.project(block.x, block.z)
                return p.x > -2 * p.scale && p.x < width + 2 * p.scale && p.y < height + 3 * p.scale
            })
            for (const block of visible) {
                back.globalAlpha = min(1, (16 + block.z - focus.z) / 11)
                shadow(back, view, block)
            }
            for (const block of visible) {
                const ctx = block.z > position.z ? front : back
                ctx.globalAlpha = min(1, (16 + block.z - focus.z) / 11)
                obstacle(ctx, view, block)
            }
            back.globalAlpha = 1
        },
        robot(view: View, position: Point) {
            const p = view.project(position.x, position.z)
            const tilt = Math.atan2(distance * sin(view.tilt), distance * cos(view.tilt) + view.focus.z - position.z)
            return { ...p, radius: p.scale * radius, tilt }
        },
    }
}
