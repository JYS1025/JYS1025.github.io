// Run with node scripts/train-driver.mjs. Distil an obstacle-aware steering
// rule into a 12 → 32 → 2 tanh network. No visitor input enters this file.
import { writeFileSync } from "node:fs"

let seed = 1025
const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
const signed = () => 2 * random() - 1
const layer = (rows, cols) => Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => signed() * .16))
const hidden = layer(32, 12)
const output = layer(2, 32)
const dot = (weights, values) => weights.reduce((sum, w, i) => sum + w * values[i], 0)

// Targets vary in bearing, momentum, and clearance in eight compass sectors.
// The teacher compensates for drift and steers away from nearby surfaces.
function example() {
    const angle = random() * Math.PI * 2
    const state = [Math.cos(angle), Math.sin(angle), signed(), signed()]
    let x = state[0] - .22 * state[2], z = state[1] - .22 * state[3]
    for (let i = 0; i < 8; i++) {
        const proximity = random() < .16 ? random() : 0
        state.push(proximity)
        x -= .68 * proximity * Math.cos(i * Math.PI / 4)
        z -= .68 * proximity * Math.sin(i * Math.PI / 4)
    }
    const norm = Math.max(.7, Math.hypot(x, z))
    return { state, action: [x / norm, z / norm] }
}

for (let n = 0; n < 80000; n++) {
    const { state, action } = example()
    const h = hidden.map(row => Math.tanh(dot(row, state)))
    const rate = .025 / (1 + n / 16000)
    const error = output.map((row, i) => rate * (dot(row, h) - action[i]))
    for (let j = 0; j < h.length; j++) {
        const delta = (1 - h[j] ** 2) * (output[0][j] * error[0] + output[1][j] * error[1])
        for (let k = 0; k < state.length; k++) hidden[j][k] -= delta * state[k]
        for (let k = 0; k < 2; k++) output[k][j] -= error[k] * h[j]
    }
}

// Odd symmetry (opposite bearing → opposite direction) needs no bias terms.
const round = rows => rows.map(row => row.map(w => +w.toFixed(5)))
const weights = { hidden: round(hidden), output: round(output) }
writeFileSync(new URL("../app/about/driver-weights.json", import.meta.url), JSON.stringify(weights) + "\n")
