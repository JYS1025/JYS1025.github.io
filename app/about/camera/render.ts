import { createSurface } from "../robot/surface"
import { album, photo } from "@/components/sections/scenes"
import type { Camera } from "./model"
import { vertex, fragment } from "./shaders"

// Wrap a strip of photographs around the equator of the ceramic roller.
// Duplicate the frame on the UV seam to keep the perforations continuous.
function film(images: HTMLImageElement[]) {
    const canvas = document.createElement("canvas")
    canvas.width = 1024
    canvas.height = 512
    const pen = canvas.getContext("2d")!
    const box = (x: number, y: number, w: number, h: number, color: string) => {
        pen.fillStyle = color
        pen.fillRect(x, y, w, h)
    }
    box(0, 0, 1024, 512, "#e6ebe0")
    pen.translate(0, 256)
    for (const side of [-1, 1]) {
        box(0, side * 65, 1024, 1.5, "#91978f")
        box(0, side * 65 + 1.5, 1024, 1.5, "#ffffff")
        box(0, side * 167, 1024, 2, "#9ba399")
        for (let i = 0; i < 4; i++) {
            const x = 97 + 57 * side + 256 * i
            box(x, side < 0 ? -167 : 66, 1.5, 102, "#a5aba2")
            box(x + 1.5, side < 0 ? -167 : 66, 1, 102, "#ffffff")
            for (let j = 0; j < 3; j++) box(x + 18 + j * 10, side * 134 - 9, 4, 18, "#3e4141")
            box(x - 28, side * 76, 15, 4, "#666a62")
            box(x - 49, side * 76, 15, 4, "#ff6834")
        }
    }
    box(0, -56, 1024, 112, "#12161a")
    const step = canvas.width / images.length
    images.forEach((picture, i) => {
        const w = step - 10, h = 76
        for (const x of i === 0 ? [0, canvas.width] : [step * i]) {
            box(x - w / 2, -h / 2, w, h, "#455361")
            if (picture.naturalWidth) {
                const scale = Math.max(w / picture.naturalWidth, h / picture.naturalHeight)
                const sw = w / scale, sh = h / scale
                pen.drawImage(picture, (picture.naturalWidth - sw) / 2, (picture.naturalHeight - sh) / 2,
                    sw, sh, x - w / 2, -h / 2, w, h)
            }
            for (let k = 0; k < 8; k++) {
                const left = x - step / 2 + step * (k + .5) / 8 - 5
                box(left, -49, 10, 7, "#e2e2d9")
                box(left, 42, 10, 7, "#e2e2d9")
            }
        }
    })
    return canvas
}

export function renderer(canvas: HTMLCanvasElement, camera: Camera, redraw: () => void) {
    const surface = createSurface(canvas, Object.values(camera), vertex, fragment)
    if (!surface) return null
    const { gl, program } = surface
    const [closing, attention, up] = ["closing", "attention", "upDir"].map(name => gl.getUniformLocation(program, name))
    const photos = album.slice(0, 6).map(({ id }) => {
        const image = new Image()
        image.src = photo(id)
        return image
    })
    let alive = true
    // Render immediately while the film frames are decoding.
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE,
        new Uint8Array([225, 231, 217, 255]))
    Promise.allSettled(photos.map(img => img.decode())).then(() => {
        if (!alive) return
        surface.upload(film(photos))
        redraw()
    })

    return {
        paint(sx: number, sy: number, tilt: number, iris: number, focus: number) {
            gl.uniform3f(up, 0, Math.cos(tilt), Math.sin(tilt))
            gl.uniform1f(closing, iris)
            gl.uniform1f(attention, focus)
            surface.paint(sx, sy)
        },
        dispose() {
            alive = false
            surface.dispose()
        },
    }
}
