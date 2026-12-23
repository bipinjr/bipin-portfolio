import { internships, offers } from '../data/profile'
import { bySlug, projects } from '../data/projects'

// Search titles and descriptions, shared by the page frame (in the browser) and the build step
// that writes a plain HTML copy of each page for crawlers that don't run scripts.

export const SITE = 'https://bipinjr.vercel.app'
export const DEFAULT_DESCRIPTION =
  "Bipin A (Bipin Anthony, bipinjr) is a BCA student (2024–2027) at KLE S. Nijalingappa College, Bengaluru, and a freelance full-stack and AI developer."

const clip = (text: string) => (text.length > 160 ? `${text.slice(0, 157).replace(/\s+\S*$/, '')}…` : text)

/** Search titles and descriptions for the pages people find through Google. Other pages keep their island names. */
export function seoFor(path: string): { title: string; description: string } | null {
  if (path === '/') return { title: 'Bipin A (Bipin Anthony, bipinjr) | BCA student and full-stack developer, Bengaluru', description: DEFAULT_DESCRIPTION }
  if (path === '/services' || path === '/work')
    return {
      title: 'Freelance web developer in Bengaluru, Karnataka | Bipin A',
      description:
        'Hire Bipin A, a freelance web and AI developer in Bengaluru, Karnataka: business websites with bookings, event sign-up sites, automations, AI tools and MVP builds for businesses and startups across India and abroad.',
    }
  const offer = offers.find((o) => path === `/work/${o.id}`)
  if (offer)
    return {
      title: `${offer.title} | Freelance developer in Bengaluru, Karnataka | Bipin A`,
      description: `${offer.usedFor} Built by Bipin A, a freelance developer in Bengaluru, Karnataka, for ${offer.who}.`,
    }
  // each project page gets its own title and description, so Google doesn't see 14 pages with the home page's text
  const project = path.startsWith('/projects/') ? bySlug(path.slice('/projects/'.length).replace(/\/$/, '')) : undefined
  if (project) {
    const firstLine = project.built.split('. ')[0].replace(/\.$/, '')
    return { title: `${project.name} | Project by Bipin A (bipinjr)`, description: clip(`${project.problem} ${firstLine}.`) }
  }
  if (path === '/projects') {
    const real = projects.filter((p) => !p.placeholder)
    return {
      title: 'Projects by Bipin A (bipinjr) | Web apps, AI tools and automations',
      description: clip(`${real.length} projects by Bipin A, a full-stack and AI developer in Bengaluru, including ${real.slice(0, 3).map((p) => p.name).join(', ')}: the problem each one solves and what was built.`),
    }
  }
  if (path === '/story')
    return {
      title: "Bipin A's story | BCA at KLE S. Nijalingappa College and internships",
      description: clip(`Bipin A's BCA at KLE S. Nijalingappa College, Bengaluru, and ${internships.length} internships in full-stack development and AI/ML, newest first.`),
    }
  if (path === '/about') return { title: 'About Bipin A (Bipin Anthony) | BCA student and full-stack developer, Bengaluru', description: DEFAULT_DESCRIPTION }
  if (path === '/contact')
    return {
      title: 'Hire a freelance developer in Bengaluru, Karnataka | Contact Bipin A',
      description: 'Send Bipin A a few lines about your website, app, AI tool or automation. Based in Bengaluru, Karnataka, working with clients across India and abroad.',
    }
  return null
}
