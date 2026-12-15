import { orbit } from "./airplane"

// land.png encodes Natural Earth land relief with sea level at 128.
function readRelief(image: HTMLImageElement) {
    const { width, height } = image
    const buffer = document.createElement("canvas")
    buffer.width = width
    buffer.height = height
    const ctx = buffer.getContext("2d")!
    ctx.drawImage(image, 0, 0)
    const data = ctx.getImageData(0, 0, width, height).data
    const relief = new Float32Array(width * height)
    for (let i = 0; i < relief.length; i++) relief[i] = (data[i*4] - 128) * .47
    return relief
}

// Inverse orthographic projection. Build the lighting and latitude tables once per size.
function project(size: number, width: number, height: number) {
    const angle = 22 * Math.PI / 180
    const cos = Math.cos(angle), sin = Math.sin(angle)
    const pixels = new ImageData(size, size)
    const longitude = new Float32Array(size * size)
    const row = new Int32Array(size * size)
    const light = new Float32Array(size * size)
    const radius = size / 2
    for (let i = 0; i < light.length; i++) {
        const x = ((i % size) + 0.5 - radius) / radius
        const y = (radius - Math.floor(i / size) - 0.5) / radius
        const r2 = x * x + y * y
        if (r2 > 1) continue
        const z = Math.sqrt(1 - r2)
        longitude[i] = (Math.atan2(x, z * cos - y * sin) / (2 * Math.PI) + 0.5) * width
        row[i] = Math.floor((0.5 - Math.asin(y * cos + z * sin) / Math.PI) * height) * width
        const diffuse = -.55*x + .46*y + .68*z
        light[i] = 148 + 90 * Math.pow(Math.max(0, diffuse), .71) + 7 * (1-z) ** 3
        pixels.data[i*4+3] = Math.min(255, (1 - r2) * radius * 190)
    }
    return { pixels, longitude, row, light }
}

export function mountEarth(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const image = new Image()
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)")
    let visible = false
    let frame = 0, last = 0, time = 0, turn = 0, pointer = 0
    let relief: Float32Array | undefined
    let sphere: ReturnType<typeof project> | undefined

    function render() {
        if (!sphere || !relief || !ctx) return
        const { pixels, longitude, row, light } = sphere
        const { width } = image
        const shift = ((109 + time * 12 + turn) % 360) / 360 * width
        const data = pixels.data
        for (let i = 0; i < light.length; i++) {
            if (!light[i]) continue
            const u = longitude[i] + shift
            const left = Math.floor(u)
            const fraction = u - left
            const a = relief[row[i] + (left % width)]
            const b = relief[row[i] + ((left + 1) % width)]
            const value = light[i] + a + fraction * (b - a)
            data[i*4] = value + 3
            data[i*4+1] = value + 1
            data[i*4+2] = value - 3
        }
        const inset = (canvas.width - pixels.width) / 2
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        ctx.putImageData(pixels, inset, inset)
        orbit(ctx, pixels.width / 2, time)
    }

    function animate(now: number) {
        frame = requestAnimationFrame(animate)
        if (now - last < 1000/40) return
        time += Math.min(65, now-last) / 1000
        last = now
        turn += (pointer - turn) * .065
        render()
    }
    function sync() {
        cancelAnimationFrame(frame)
        if (!relief || !visible || document.hidden || canvas.closest("button")?.dataset.state === "open") return
        render()
        if (!reduced.matches) frame = requestAnimationFrame(animate)
    }
    function resize() {
        if (!relief) return
        const size = Math.min(576, Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio) / 6) * 4)
        if (!size || (sphere && size === sphere.pixels.width)) return
        canvas.width = canvas.height = size * 1.5
        sphere = project(size, image.width, image.height)
        render()
    }
    function move(event: PointerEvent) {
        const box = canvas.getBoundingClientRect()
        pointer = ((event.clientX - box.left) / box.width - .5) * 32
    }
    function leave() { pointer = 0 }
    const viewport = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting
        sync()
    })
    const observer = new ResizeObserver(resize)
    const button = canvas.parentElement!
    const modal = new MutationObserver(sync)
    modal.observe(button, { attributes: true, attributeFilter: ["data-state"] })
    viewport.observe(canvas)
    observer.observe(canvas)
    button.addEventListener("pointermove", move)
    button.addEventListener("pointerleave", leave)
    document.addEventListener("visibilitychange", sync)
    reduced.addEventListener("change", sync)
    image.onload = () => {
        relief = readRelief(image)
        resize()
        sync()
    }
    image.src = "/land.png"
    return () => {
        image.onload = null
        cancelAnimationFrame(frame)
        modal.disconnect()
        observer.disconnect()
        viewport.disconnect()
        button.removeEventListener("pointermove", move)
        button.removeEventListener("pointerleave", leave)
        document.removeEventListener("visibilitychange", sync)
        reduced.removeEventListener("change", sync)
    }
}
