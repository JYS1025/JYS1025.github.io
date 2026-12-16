import { at, type Mesh } from "./geometry"
import { movement, sceneHeight } from "./motion"
import { vertex, fragment } from "./shaders"
import type { CreateScene } from "./stage"
import { createSurface } from "./surface"

// bb-8.glb has two rigid meshes with interleaved position/normal/UV data,
// unsigned-short indices and a single embedded colour atlas.
type RobotAsset = {
    bufferViews: { byteOffset: number, byteLength: number, byteStride?: number }[]
    accessors: { bufferView: number, count: number }[]
    meshes: { name: string, primitives: { attributes: { POSITION: number }, indices: number }[] }[]
    images: { bufferView: number, mimeType: string }[]
}

function unpack(buffer: ArrayBuffer) {
    const header = new DataView(buffer)
    if (header.getUint32(0, true) !== 0x46546c67) throw new Error("Invalid GLB")
    const length = header.getUint32(12, true)
    const glb: RobotAsset = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, length)))
    const binary = 28 + length
    function mesh(name: string): Mesh {
        const part = glb.meshes.find(item => item.name === name)?.primitives[0]
        if (!part) throw new Error(`Missing ${name} mesh`)
        const v = glb.bufferViews[glb.accessors[part.attributes.POSITION].bufferView]
        const i = glb.bufferViews[glb.accessors[part.indices].bufferView]
        if (v.byteStride !== 32) throw new Error("Unexpected vertex format")
        return {
            vertices: new Float32Array(buffer, binary + v.byteOffset, v.byteLength / 4),
            indices: new Uint16Array(buffer, binary + i.byteOffset, i.byteLength / 2),
            transform: at(),
        }
    }
    const image = glb.images[0]
    const { byteOffset, byteLength } = glb.bufferViews[image.bufferView]
    const atlas = new Blob([new Uint8Array(buffer, binary + byteOffset, byteLength)], { type: image.mimeType })
    return { body: mesh("Body"), head: mesh("Head"), atlas }
}

export const createBB8: CreateScene = async (canvas, signal) => {
    const response = await fetch("/bb-8.glb", { signal })
    if (!response.ok) throw new Error(`Could not load model (${response.status})`)
    const { body, head, atlas } = unpack(await response.arrayBuffer())
    const image = await createImageBitmap(atlas)
    const surface = signal.aborted ? null : createSurface(canvas, [body, head], vertex, fragment)
    try {
        if (!surface) return null
        surface.upload(image)
    } finally {
        image.close()
    }
    const { gl, program } = surface
    const headUp = gl.getUniformLocation(program, "headUp")
    const groundUp = gl.getUniformLocation(program, "groundUp")
    const move = movement(!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return {
        height: sceneHeight,
        paint(dt, cursor, sx, sy, drive) {
            const pose = move(dt, cursor, drive)
            body.transform = pose.body
            head.transform = pose.head
            gl.uniform3f(groundUp, 0, Math.cos(pose.tilt), Math.sin(pose.tilt))
            gl.uniform3f(headUp, pose.head[4], pose.head[5], pose.head[6])
            surface.paint(sx, sy)
            return pose.floor
        },
        dispose: surface.dispose,
    }
}
