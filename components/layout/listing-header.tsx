import { CollectionArt, type Collection } from "@/components/sections/collection-art"

interface ListingHeaderProps {
    title: Collection
    description: string
    children?: React.ReactNode
}

export function ListingHeader({ title, description, children }: ListingHeaderProps) {
    return (
        <header className="listing-heading">
            <div className="listing-title">
                <h1>{title}</h1>
                <CollectionArt title={title} />
            </div>
            <p>{description}</p>
            {children}
        </header>
    )
}

interface FilterProps {
    label: string
    options: { name: string, count: number }[]
    value: string
    onChange: (name: string) => void
}

export function Filters({ label, options, value, onChange }: FilterProps) {
    return (
        <div className="filters" role="group" aria-label={label}>
            {options.map(({ name, count }) => (
                <button key={name} type="button" aria-pressed={name === value} onClick={() => onChange(name)}>
                    {name} <span>({count})</span>
                </button>
            ))}
        </div>
    )
}
