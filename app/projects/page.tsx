import type { Metadata } from "next"
import { getGithubRepos } from "@/lib/github"
import { ProjectList } from "@/components/projects/project-list"

export const metadata: Metadata = {
    title: "Projects",
    description: "Open source projects, research code and tools by Yoonseong Jeong.",
}

export default async function ProjectsPage() {
    return <ProjectList projects={await getGithubRepos()} />
}
