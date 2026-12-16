import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { ArrowUpRight, Braces, Database, Layers, Plus } from "lucide-react"
import { Hero } from "@/components/sections/hero"
import { email } from "@/components/layout/links"
import { ModeToggle } from "@/components/ui/mode-toggle"
import { Diffusion, Geometry, Laurel, NeuralDynamics } from "./figures"
import { Playground } from "./playground"
import "./playground.css"

export const metadata: Metadata = {
    title: "About",
    description: "Research interests and experience of Yoonseong Jeong at KAIST.",
}

const labs = [
    {
        name: "Algorithmic General Intelligence Laboratory (AGI-LAB)",
        short: "AGI-LAB",
        dates: "Jun 2026 – Present",
        current: true,
        advisor: "Jinwoo Shin",
        topic: "Coding agent for GUI manipulation",
        summary: "I study how agents can write code to interact with buttons, menus and other controls in graphical user interfaces.",
    },
    {
        name: "Big Data Analytics and Learning Lab (BigDyL)",
        short: "BigDyL Lab",
        dates: "Aug 2025 – May 2026",
        advisor: "Noseong Park",
        topic: "Faster sampling for diffusion language models",
        summary: "I designed higher-order geometric and extrapolation algorithms for discrete diffusion language models, including Geodesic Momentum Sampling.",
    },
    {
        name: "Brain × Machine Intelligence Lab (BMI)",
        short: "BMI Lab",
        dates: "Jun – Aug 2025",
        advisor: "Sang Wan Lee",
        topic: "Decoding cognitive states via Deep Neural Experimenter",
        summary: "I visualized attention maps to study cognitive decoding and how cognitive states change during one-shot and incremental learning.",
    },
]

const interests = [
    {
        title: "Generative models",
        description: "Discrete diffusion language models and score-based generative models.",
        href: "/blog?topic=Artificial%20Intelligence",
        Figure: Diffusion,
    },
    {
        title: "Neuroscience & AGI",
        description: "Neural dynamics and their connection to artificial general intelligence.",
        href: "/blog?topic=Neuroscience",
        Figure: NeuralDynamics,
    },
    {
        title: "Mathematical foundations",
        description: "Information geometry, sampling theory and DPM‑Solver.",
        href: "/blog/geodesic-momentum-sampling",
        Figure: Geometry,
    },
]

const honors = [
    { year: "2026", term: "Spring" },
    { year: "2025", term: "Fall" },
    { year: "2025", term: "Spring" },
]

const books = [
    "The Sorrows of Young Werther",
    "The Stranger",
    "Siddhartha",
    "The Judgment",
    "Status Anxiety",
]

export default function AboutPage() {
    return (
        <Hero about>
            <Playground />
            <ProfileCopy />
        </Hero>
    )
}

function ProfileCopy() {
    return (
        <div className="profile-copy">
            <div className="profile-intro">
                <p>
                    <strong>I’m a senior at KAIST’s School of Computing</strong>, studying intelligence through
                    the lenses of mathematics and biology.
                </p>
                <p>
                    My work spans <Link href="/blog?topic=Artificial%20Intelligence">generative models</Link>,
                    {" "}<Link href="/blog?topic=Neuroscience">neural dynamics</Link> and
                    {" "}<Link href="/blog/geodesic-momentum-sampling">sampling theory</Link>.
                    I’m working on a coding agent for GUI manipulation at <a href="https://alinlab.kaist.ac.kr/">AGI-LAB</a>.
                </p>
            </div>

            <section className="profile-section" id="research-experience">
                <h2>Research experience at KAIST</h2>
                <ol className="lab-timeline">
                    {labs.map(lab => (
                        <li key={lab.name} aria-current={lab.current ? "step" : undefined}>
                            <details className="lab">
                                <summary>
                                    <span className="lab-heading">
                                        <strong>{lab.short}</strong>
                                        <small>{lab.dates}</small>
                                    </span>
                                    <span className="lab-topic">{lab.topic}</span>
                                    <span className="lab-toggle" aria-hidden><Plus /></span>
                                </summary>
                                <div className="lab-detail">
                                    <p><strong>{lab.name}</strong></p>
                                    <p>{lab.summary}</p>
                                    <p>Advisor · Prof. {lab.advisor}</p>
                                </div>
                            </details>
                        </li>
                    ))}
                </ol>
            </section>

            <section className="profile-section">
                <h2>Research interests</h2>
                <ul className="interest-list">
                    {interests.map(({ title, description, href, Figure }) => (
                        <li key={title}>
                            <Link href={href}>
                                <Figure />
                                <span>
                                    <strong>{title} <ArrowUpRight aria-hidden /></strong>
                                    <span>{description}</span>
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>

            <section className="profile-section" id="honors">
                <h2>Honors &amp; awards</h2>
                <ul className="honor-list">
                    {honors.map(({ year, term }) => (
                        <li key={year + term}>
                            <time dateTime={year}><Laurel />{year}</time>
                            <strong>KAIST Dean’s List</strong>
                            <span>{term}</span>
                        </li>
                    ))}
                </ul>
            </section>

            <section className="profile-section">
                <h2>Tools</h2>
                <ul className="research-tools">
                    <li><Braces aria-hidden />Python, C++, Rust, Scala</li>
                    <li><Layers aria-hidden />PyTorch, Hugging Face</li>
                    <li><Database aria-hidden />SQL, LaTeX</li>
                </ul>
            </section>

            <section className="profile-section">
                <h2>Beyond research</h2>
                <p>
                    I take photographs and read <Link href="/blog?topic=Philosophy">philosophy</Link> and
                    {" "}<Link href="/blog?topic=Book%20Review">literature</Link>. I return to Kant’s
                    <em> Critique of Pure Reason</em> and the work of Nietzsche, Camus and Foucault.
                </p>
                <figure className="bookshelf">
                    <figcaption>Favorite books</figcaption>
                    <ul>
                        {books.map(title => (
                            <li key={title}>
                                {title === "The Stranger"
                                    ? <Link href="/blog/stranger-albert-camus">{title} <ArrowUpRight aria-label="Read my review" /></Link>
                                    : <span>{title}</span>}
                            </li>
                        ))}
                    </ul>
                </figure>
            </section>

            <section className="profile-section portrait-note" id="contact">
                <div className="portrait">
                    <Image src="/profile.jpg" alt="Yoonseong Jeong" width={496} height={638} />
                </div>
                <div>
                    <h2>Get in touch</h2>
                    <a href={`mailto:${email}`}>{email}</a>
                    <p><Link href="/projects">Projects</Link> · <Link href="/publications">Publications</Link></p>
                </div>
            </section>
            <div className="profile-section profile-links">
                <Link href="/blog">Blog</Link>
                <a href="/rss.xml">RSS</a>
                <Link href="/">Home</Link>
                <ModeToggle />
            </div>
            <p className="model-credit">
                <a href="https://sketchfab.com/3d-models/bb-8-rolling-robot-9ee6fcde4f014ac6b8e11227e55ce499">
                    BB-8 by paukoff
                </a>
                {" · "}<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
                {" · Adapted for the web"}
            </p>
        </div>
    )
}
