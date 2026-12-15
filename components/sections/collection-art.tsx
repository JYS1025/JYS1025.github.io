import { CodeXml } from "lucide-react"
import { covers, photo } from "./scenes"

function Notebook() {
    return (
        <div className="notebook">
            <div className="journal-print" style={{ backgroundImage: `url(${photo(covers.print)})` }} />
            <div className="journal-ribbon" />
            <div className="journal-binding">
                <div className="journal-stamp">Field Notes</div>
                <div className="journal-photo" style={{ backgroundImage: `url(${photo(covers.journal)})` }} />
                <div className="journal-author">Yoonseong Jeong</div>
            </div>
        </div>
    )
}

function ProjectFolder() {
    return (
        <div className="project-folder">
            <div className="folder-back" />
            <div className="folder-grid" />
            <div className="folder-code">
                <div><b>import</b> torch</div>
                <div><b>from</b> torch <b>import</b> nn</div>
                <br />
                <div><b>class</b> Model(nn.Module):</div>
            </div>
            <div className="folder-front">
                <CodeXml />
                <div className="folder-label">JYS1025</div>
            </div>
        </div>
    )
}

// A family of projected rings creates the wire sculpture on the manuscript.
function WireFigure() {
    return (
        <svg viewBox="0 0 160 112" fill="none" stroke="currentColor">
            <g transform="rotate(-24 80 56)" strokeWidth="1">
                {Array.from({ length: 33 }, (_, i) => {
                    const x = (i - 16) / 16
                    const cx = (80 + x * 51).toFixed(2)
                    const cy = (56 + 12 * Math.sin(Math.PI * x)).toFixed(2)
                    const ry = (27 + 10 * Math.cos(4 * x)).toFixed(2)
                    return (
                        <ellipse key={i} cx={cx} cy={cy} rx="17" ry={ry}
                            transform={`rotate(${i * 4 - 64} ${cx} ${cy})`} />
                    )
                })}
            </g>
        </svg>
    )
}

function Manuscript() {
    return (
        <div className="manuscript">
            <div className="page-stack" />
            <div className="page-stack" />
            <div className="manuscript-cover">
                <div className="paper-kicker">Research notes<span>KAIST</span></div>
                <div className="paper-name">Geodesic<br />Momentum<br />Sampling</div>
                <WireFigure />
                <div className="paper-byline">Yoonseong Jeong</div>
            </div>
        </div>
    )
}

const artwork = {
    Blog: Notebook,
    Projects: ProjectFolder,
    Publications: Manuscript,
}

export type Collection = keyof typeof artwork

export function CollectionArt({ title }: { title: Collection }) {
    const ObjectArt = artwork[title]
    return <div className="collection-art" aria-hidden><ObjectArt /></div>
}
