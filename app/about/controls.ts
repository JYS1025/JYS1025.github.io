import type { Point } from "./simulation"

type Pixel = { x: number, y: number }
type Commands = {
    moveTo(p: Pixel | null): void
    zoom(delta: number): void
    reset(): void
}

const keys = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]

export function controls(stage: HTMLElement, commands: Commands, signal: AbortSignal) {
    const surface = stage.querySelector<HTMLElement>(".play-surface")!
    const stick = stage.querySelector<HTMLElement>(".play-stick")!
    const knob = stick.querySelector("i")!
    const held = new Set<string>()
    const taps = new Map<string, number>()
    let cursor: Pixel | null = null
    let touch: (Pixel & { id: number, range: number, drag: boolean }) | null = null
    let steering = { x: 0, z: 0 }, boost = false

    function release() {
        touch = null
        steering = { x: 0, z: 0 }
        stick.removeAttribute("data-active")
    }
    function clear() {
        release()
        held.clear()
        taps.clear()
        boost = false
        cursor = null
    }
    window.addEventListener("keydown", e => {
        if (e.altKey || e.ctrlKey || e.metaKey) return
        if (e.code === "KeyR" && !e.repeat) commands.reset()
        if (e.key === "Shift") boost = true
        if (!keys.includes(e.code)) return
        e.preventDefault()
        if (!held.has(e.code)) {
            // Even a tap shorter than one frame should nudge the ball.
            held.add(e.code)
            taps.set(e.code, performance.now() + 88)
            commands.moveTo(null)
            cursor = null
        }
    }, { signal })
    window.addEventListener("keyup", e => {
        held.delete(e.code)
        if (e.key === "Shift") boost = false
    }, { signal })

    surface.addEventListener("pointerdown", e => {
        if (!e.isPrimary || e.button !== 0) return
        surface.setPointerCapture(e.pointerId)
        commands.moveTo(null)
        const range = Math.min(65, Math.max(41, innerWidth * .09))
        touch = { x: e.clientX, y: e.clientY, id: e.pointerId, range, drag: false }
        stick.style.width = stick.style.height = range * 2 + "px"
        stick.style.transform = `translate3d(${touch.x-range}px, ${touch.y-range}px, 0)`
    }, { signal })
    surface.addEventListener("pointermove", e => {
        if (!e.isPrimary) return
        if (e.pointerType !== "touch") cursor = { x: e.clientX, y: e.clientY }
        if (!touch || touch.id !== e.pointerId) return
        const dx = e.clientX - touch.x, dy = e.clientY - touch.y
        const length = Math.hypot(dx, dy)
        if (length < 5 && !touch.drag) return
        touch.drag = true
        const r = Math.max(touch.range, length)
        steering = { x: dx / r, z: dy / r }
        knob.style.transform = `translate(${steering.x * touch.range}px, ${steering.z * touch.range}px)`
        stick.setAttribute("data-active", "")
    }, { signal })
    surface.addEventListener("pointerup", e => {
        if (touch?.id !== e.pointerId) return
        if (!touch.drag) commands.moveTo({ x: e.clientX, y: e.clientY })
        release()
    }, { signal })
    for (const name of ["pointercancel", "lostpointercapture"] as const) {
        surface.addEventListener(name, e => { if (touch?.id === e.pointerId) release() }, { signal })
    }
    surface.addEventListener("pointerleave", () => { cursor = null }, { signal })
    surface.addEventListener("wheel", e => {
        if (e.ctrlKey || e.metaKey) return
        e.preventDefault()
        commands.zoom(e.deltaY * (e.deltaMode === 0 ? 1 : 20))
    }, { signal, passive: false })

    return {
        clear,
        get touching() { return touch !== null },
        get cursor() { return cursor },
        get boost() { return boost },
        input(now: number): Point {
            if (touch?.drag) return steering
            const active = (code: string) => held.has(code) || (taps.get(code) ?? 0) > now
            const x = Number(active("KeyD") || active("ArrowRight")) - Number(active("KeyA") || active("ArrowLeft"))
            const z = Number(active("KeyS") || active("ArrowDown")) - Number(active("KeyW") || active("ArrowUp"))
            const length = Math.hypot(x, z) || 1
            return { x: x / length, z: z / length }
        },
    }
}
