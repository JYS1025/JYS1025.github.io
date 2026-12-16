import type { Mesh } from "./geometry"

export function createSurface(canvas: HTMLCanvasElement, meshes: Mesh[], vertex: string, fragment: string) {
    const gl = canvas.getContext("webgl", { antialias: true, alpha: true, powerPreference: "low-power" })
    if (!gl) return null

    const program = gl.createProgram()!
    const compile = (type: number, source: string) => {
        const shader = gl.createShader(type)!
        gl.shaderSource(shader, source)
        gl.compileShader(shader)
        gl.attachShader(program, shader)
        gl.deleteShader(shader)
    }
    compile(gl.VERTEX_SHADER, vertex)
    compile(gl.FRAGMENT_SHADER, fragment)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.warn(gl.getProgramInfoLog(program))
        gl.deleteProgram(program)
        return null
    }
    gl.useProgram(program)
    gl.enable(gl.DEPTH_TEST)

    const [position, normal, surface] = ["position", "normal", "surface"].map(name => {
        const location = gl.getAttribLocation(program, name)
        gl.enableVertexAttribArray(location)
        return location
    })
    const [model, scale] = ["model", "scale"]
        .map(name => gl.getUniformLocation(program, name))
    const buffers = meshes.map(mesh => {
        const vertex = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, vertex)
        gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW)
        const index = gl.createBuffer()
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index)
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW)
        return { mesh, vertex, index }
    })

    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return {
        gl,
        program,
        upload(image: TexImageSource) {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
            gl.generateMipmap(gl.TEXTURE_2D)
        },
        paint(sx: number, sy: number) {
            gl.viewport(0, 0, canvas.width, canvas.height)
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
            gl.uniform2f(scale, sx, sy)
            for (const { mesh, vertex, index } of buffers) {
                gl.uniformMatrix4fv(model, false, mesh.transform)
                gl.bindBuffer(gl.ARRAY_BUFFER, vertex)
                gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index)
                gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 32, 0)
                gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 32, 12)
                gl.vertexAttribPointer(surface, 2, gl.FLOAT, false, 32, 24)
                gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0)
            }
        },
        dispose() {
            for (const { vertex, index } of buffers) {
                gl.deleteBuffer(vertex)
                gl.deleteBuffer(index)
            }
            gl.deleteTexture(texture)
            gl.deleteProgram(program)
        },
    }
}
