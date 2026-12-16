import type { RefObject } from "react"
import { arena, camera } from "./arena"
import { controls } from "./controls"
import { driver, type Phase } from "./driver"
import { radius, simulation, speed } from "./simulation"
import { contactOffset, sceneHeight, tilt, type Drive } from "./robot/motion"

const { abs, exp, hypot, max, min, sin } = Math
const clamp = (n: number) => min(1, max(0, n))

export function startExperiment(stage: HTMLElement, trigger: HTMLElement, drive: RefObject<Drive | null>, onPhase: (phase: Phase) => void) {
    const dialog = stage.parentElement!
    const anchor = trigger.querySelector<HTMLElement>(".play-anchor")!
    const surface = stage.querySelector<HTMLElement>(".play-surface")!
    const reward = stage.querySelector<HTMLElement>(".play-reward")!
    const reduced = matchMedia("(prefers-reduced-motion: reduce)")
    const pilot = driver(!reduced.matches)
    let phase = pilot.phase
    onPhase(phase)
    const events = new AbortController()
    const { signal } = events
    let home = anchor.getBoundingClientRect()
    let scene = arena(stage), world = simulation()
    let zoom = 1, zoomTarget = 1, trace = false
    let view = camera(scene.width, scene.height, world.focus, zoom)
    let frame = 0, last = 0, arrival = 0
    const travel = { x: 0, z: 0 }
    let previousX = 0, previousY = 0

    const controller = controls(stage, {
        moveTo(point) {
            if (!point) return world.go(null)
            const robot = scene.robot(view, world.position)
            const over = hypot(point.x - robot.x, point.y - robot.y + robot.radius) < robot.radius * 1.14
            world.go(over ? null : view.unproject(point.x, point.y))
        },
        zoom(delta) { zoomTarget = max(.76, min(1.38, zoomTarget * exp(-delta * .0015))) },
        reset,
    }, signal)

    function reset() {
        controller.clear()
        pilot.reset()
        world = simulation()
        zoomTarget = 1
        view = camera(scene.width, scene.height, world.focus, zoom)
    }
    function resize() {
        home = anchor.getBoundingClientRect()
        if (scene.width !== innerWidth || scene.height !== innerHeight) scene = arena(stage)
    }

    function drawRobot(blend: number) {
        const p = scene.robot(view, world.position)
        const angle = tilt + (p.tilt - tilt) * blend
        const scale = 1 + blend * (p.radius * sceneHeight / home.height - 1)
        const dx = (p.x - home.left - home.width / 2) * blend
        const dy = (p.y - contactOffset(angle) * p.radius - home.top - home.height / 2) * blend
        // During the handoff use the actual screen displacement. Once in the
        // environment only world travel rotates the shell, never camera motion.
        if (blend < 1 && !reduced.matches) {
            const pixels = scale * home.height / sceneHeight
            travel.x += (dx - previousX) / pixels
            travel.z += .65 * (dy - previousY) / pixels
        }
        previousX = dx
        previousY = dy
        const pointer = controller.cursor
        const aim = pointer ? {
            x: (pointer.x - p.x) / (view.width * .39),
            y: (pointer.y - p.y + p.radius * 2.25) / (view.height * .54),
        } : { x: -.2, y: -.13 }
        trigger.style.setProperty("--placement", `translate3d(${dx}px,${dy}px,0) scale(${scale})`)
        trigger.style.setProperty("--shadow-height", String(1 + (sin(angle) / sin(tilt) - 1) * .6))
        drive.current = {
            blend, tilt: angle, travel: { ...travel }, aim,
            velocity: { x: world.velocity.x / speed, z: world.velocity.z / speed },
            still: world.still,
        }
    }

    function draw(now: number) {
        const dt = last ? min(.06, (now - last) / 1000) : 0
        last = now
        const closing = dialog.dataset.state === "closed"
        arrival = reduced.matches ? Number(!closing) : clamp(arrival + dt * (closing ? -1/.56 : 1/.78))
        const { x, z } = world.position
        if (!closing) {
            const lag = min(1.65, .28 * view.width / view.unit)
            const input = pilot.drive(world, dt, controller.input(now), controller.touching)
            if (phase !== pilot.phase) {
                phase = pilot.phase
                onPhase(phase)
            }
            world.advance(dt, input, controller.boost && (phase === "watching" || phase === "off"), lag)
        }
        travel.x += (world.position.x - x) / radius
        travel.z += (world.position.z - z) / radius
        zoom += (zoomTarget - zoom) * (1 - exp(-dt * 12))
        if (abs(zoomTarget - zoom) < .0003) zoom = zoomTarget
        view = camera(scene.width, scene.height, world.focus, zoom)
        world.updateGoal(view.visible)
        const value = world.reward ? "+" + world.reward : "0"
        if (reward.textContent !== value) reward.textContent = value
        scene.draw(view, world, trace, pilot.guide)
        drawRobot(arrival * arrival * (3 - 2 * arrival))
        if (!closing || arrival > 0) frame = requestAnimationFrame(draw)
    }
    function stop() {
        pilot.reset()
        world.stop()
        controller.clear()
    }
    function refresh() {
        stop()
        last = 0
        cancelAnimationFrame(frame)
        if (!document.hidden) frame = requestAnimationFrame(draw)
    }
    window.addEventListener("blur", stop, { signal })
    reduced.addEventListener("change", () => pilot.reset(!reduced.matches), { signal })
    document.addEventListener("visibilitychange", refresh, { signal })
    const observer = new ResizeObserver(resize)
    observer.observe(surface)
    observer.observe(anchor)
    trigger.dataset.driving = "true"
    refresh()

    return {
        reset,
        toggleMimic() { pilot.reset(pilot.phase === "off") },
        showTrace(on: boolean) { trace = on },
        dispose() {
            cancelAnimationFrame(frame)
            observer.disconnect()
            events.abort()
            drive.current = null
            delete trigger.dataset.driving
            trigger.style.removeProperty("--placement")
            trigger.style.removeProperty("--shadow-height")
        },
    }
}
