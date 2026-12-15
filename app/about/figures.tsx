// Decorative figures, rendered once as part of the static About page.
export function Diffusion() {
    return (
        <svg viewBox="0 0 80 80" fill="currentColor" aria-hidden>
            {Array.from({ length: 96 }, (_, i) => (
                <circle key={i} cx={(40 + Math.sqrt(i) * 3.5).toFixed(2)} cy="40" r={2.8 - i * .019}
                    transform={`rotate(${i * 137.51} 40 40)`} />
            ))}
        </svg>
    )
}

export function NeuralDynamics() {
    const outer = [20, 40, 60]
    const middle = [10, 30, 50, 70]
    return (
        <svg viewBox="0 0 80 80" fill="currentColor" aria-hidden>
            <g stroke="currentColor" strokeWidth=".9" opacity=".76" fill="none">
                {middle.map(y => (
                    <path key={y} d={outer.map(row => `M9 ${row} L40 ${y} L71 ${row}`).join(" ")} />
                ))}
            </g>
            {[outer, middle, outer].map((layer, i) => (
                <g key={i} stroke="var(--bg)" strokeWidth="1.8">
                    {layer.map(y => <circle key={y} cx={9 + i * 31} cy={y} r="5" />)}
                </g>
            ))}
        </svg>
    )
}

export function Geometry() {
    return (
        <svg viewBox="0 0 80 80" stroke="currentColor" fill="none" aria-hidden>
            <g strokeWidth="1.05">
                {Array.from({ length: 18 }, (_, i) => (
                    <ellipse key={i} rx="23" ry="11.5" cx="52" cy="40" transform={`rotate(${20 * i} 40 40)`} />
                ))}
            </g>
        </svg>
    )
}

export function Laurel() {
    return (
        <svg viewBox="0 0 100 56" fill="currentColor" aria-hidden>
            {[1, -1].map(side => (
                <g key={side} transform={side === 1 ? undefined : "translate(100) scale(-1 1)"}>
                    <path d="M35 51Q6 44 14 13" stroke="currentColor" strokeWidth="1" fill="none" />
                    <path d="M14 15Q13 8 21 3Q21 11 14 15 M12 23Q6 18 8 9Q14 15 12 23
                             M12 30Q12 20 20 16Q20 24 12 30 M14 36Q5 33 3 24Q11 26 14 36
                             M18 42Q14 35 20 28Q22 36 18 42 M21 45Q10 45 6 37Q15 38 21 45
                             M28 48Q21 44 24 36Q30 41 28 48 M32 50Q24 55 15 49Q24 46 32 50" />
                </g>
            ))}
        </svg>
    )
}
