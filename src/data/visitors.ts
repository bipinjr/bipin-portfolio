import { openSource } from './profile'

// Words on the home page's two boards, kept here so the page and its plain copy for search engines always match.

export const STEPS = [
  { title: 'You send a few lines', text: "I reply within a day with how I'd build it." },
  { title: 'We have a short call', text: 'You tell me what you need, in your own words.' },
  { title: 'You click a first version', text: 'A working one, early, so you can see it before it is finished.' },
  { title: 'We shape it from there', text: 'You say what to change, and I change it.' },
]

export const mergedFixes = openSource.merged.flatMap((m) => m.prs.map((pr) => ({ ...pr, project: m.project, url: `${m.repo}/pull/${pr.n}` })))

export const DEMO = 'I built the full version of this for a faculty programme: it puts each name on a certificate and emails it.'

export const HIRING = {
  intro: "Full-stack and AI developer, finishing a BCA in Bengaluru in 2027. I work in React, TypeScript, Python, FastAPI and Supabase, and I've done six internships in full-stack and AI/ML.",
  open: 'Open to part-time roles and freelance projects, remote.',
  decodr: 'DECODR tells you whether a message, voice note, screenshot, QR code or link is a scam, in 15 Indian languages.',
  decodrWin: 'Built with Team Zenith. It won Best Technical Implementation at Colossus 3.0, where 70 teams reached the final.',
  hackmarch: "I led the tech team for HackMarch 2.0, my college's hackathon, and built and ran its site: registrations, check-in at the door and live updates.",
  merged: `${mergedFixes.length} of my fixes are now in projects I don't own. Each line opens the pull request on GitHub.`,
}
