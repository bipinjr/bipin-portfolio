// Edit projects here. Components read everything from this file.
// - featured: true  -> large entry on Work and a row on the home departure board
// - line: which of the two lines the project sits on (startup = purple, local = green)
// - links: leave a link out and its button is hidden
// - image: put the file in public/images/projects/ and set e.g. '/images/projects/skillmatch.png'

export type Line = 'startup' | 'local'

export type Project = {
  slug: string
  name: string
  short: string // station name on the map, keep it under ~14 characters
  line: Line
  featured: boolean
  problem: string
  built: string
  stack: string[]
  links: { live?: string; github?: string; caseStudy?: string }
  image?: string
  shot?: string // a still of the live site, used where the live preview can't run (phones, sites that refuse frames)
  embed?: boolean // false when the live site refuses to be shown inside another page
  event?: string // set for hackathon / buildathon projects
  proof?: { src: string; alt: string; line: string }[] // photos of the project out in the world
  placeholder?: string // marks a slot that is not a real project yet
}

export const projects: Project[] = [
  {
    slug: 'scamdecoder',
    shot: '/images/projects/scamdecoder.webp',
    name: 'DECODR',
    short: 'DECODR',
    line: 'startup',
    featured: true,
    problem: 'Scam messages, calls and links reach people faster than they can check them.',
    built:
      'Checks a suspicious message, voice note, screenshot, QR code or link, says whether it is a scam, marks each trick it uses and what to do next, in 15 Indian languages. A rule engine and an AI check work side by side, behind a web app, an Android app and a browser extension, with a Scam Radar of anonymised reports. It started as Scam Decoder, which won 1st place at Tech Anveshanam, and won Best Technical Implementation at Colossus 3.0.',
    stack: ['TypeScript', 'Android', 'Browser extension', 'Vercel'],
    links: { live: 'https://decodrjr.vercel.app', github: 'https://github.com/bipinjr/decodr-' },
    embed: false, // it opens on a guided tour that scrolls by itself, so a still shows it better
    proof: [
      { src: '/images/linkedin/colossus.webp', alt: 'Team Zenith receiving the award on stage at Colossus 3.0', line: 'Best Technical Implementation, Colossus 3.0, November 2026' },
      { src: '/images/linkedin/tech-anveshanam.webp', alt: 'Bipin A and his team on stage with their Tech Anveshanam certificates', line: '1st place as Scam Decoder, Tech Anveshanam, October 2026' },
    ],
  },
  {
    slug: 'yojana-saathi',
    shot: '/images/projects/yojana-saathi.webp',
    name: 'Yojana Saathi',
    short: 'Yojana Saathi',
    line: 'startup',
    featured: true,
    event: 'Hackathon',
    problem: 'Many families who qualify for government schemes never claim them.',
    built:
      'An AI agent that finds the government schemes a citizen qualifies for, explains why, and gets them ready to apply. Works by text, voice or a photo of a document.',
    stack: ['TypeScript', 'Groq API', 'Vercel'],
    links: { live: 'https://yoajana-saathi.vercel.app', github: 'https://github.com/bipinjr/Yoajana-Saathi' },
    embed: false,
  },
  {
    slug: 'krishivision',
    name: 'KrishiVision',
    short: 'KrishiVision',
    line: 'startup',
    featured: true,
    event: 'Hackathon',
    problem: 'Farmers need to spot crop pests early.',
    built: 'An AI agriculture platform with a multi-agent pest detection system.',
    stack: ['React', 'Vite', 'Supabase'],
    links: { github: 'https://github.com/bipinjr/KrishiVision' },
  },
  {
    slug: 'hackmarch',
    shot: '/images/projects/hackmarch.webp',
    name: 'HackMarch 2.0 registration',
    short: 'HackMarch',
    line: 'local',
    featured: true,
    problem: 'A hackathon has to register teams and mark who actually turned up.',
    built: 'A registration and live attendance marking platform, with check-in and an admin dashboard for the organisers.',
    stack: ['React', 'TypeScript'],
    links: { live: 'https://klesnc.vercel.app', github: 'https://github.com/bipinjr/klesnc' },
    proof: [
      { src: '/images/linkedin/hackmarch.webp', alt: 'Students at the registration desk at HackMarch 2.0', line: 'The registration desk on the day, March 2026' },
      { src: '/images/linkedin/hackmarch-stage.webp', alt: 'Organisers and winners on stage under the HackMarch 2.0 screen', line: 'Organisers and winners at the close' },
    ],
  },
  {
    slug: 'gravity-dance-academy',
    shot: '/images/projects/gravity-dance-academy.webp',
    name: 'Gravity Dance Academy',
    short: 'Gravity Dance',
    line: 'local',
    featured: true,
    event: 'Client demo',
    problem: 'A dance academy needs new students to find it and enrol without a phone call.',
    built: 'A website for a dance academy in Rajajinagar. The enrolment form opens WhatsApp with the message already filled in.',
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS'],
    links: { live: 'https://gravity-dance-academy-five.vercel.app', github: 'https://github.com/bipinjr/gravity-dance-academy' },
  },
  {
    slug: 'skillmatch-ai',
    shot: '/images/projects/skillmatch-ai.webp',
    name: 'SkillMatch AI',
    short: 'SkillMatch',
    line: 'startup',
    featured: false,
    problem: 'Recruiters read resumes one by one against a job description.',
    built:
      'An AI resume screener. It takes a job description and multiple resumes, extracts skills, education and experience, then scores and ranks the candidates.',
    stack: ['React', 'Supabase', 'Groq API', 'Vercel'],
    links: { live: 'https://skillmatch-ai-assistantt.vercel.app', github: 'https://github.com/bipinjr/skillmatch-ai-assistant' },
  },
  {
    slug: 'city-pulse',
    shot: '/images/projects/city-pulse.webp',
    name: 'City Pulse',
    short: 'City Pulse',
    line: 'local',
    featured: false,
    problem: 'School and PU students rarely get to explore real city data for themselves.',
    built:
      'An interactive map of Bengaluru built on kepler.gl: pick a question, press play and spot the patterns, such as where people hang out, which bus stops are busiest and how the city commutes through a weekday. Uses sample data shaped like the real city, with an AI chat and your own CSV or GeoJSON uploads.',
    stack: ['React', 'TypeScript', 'kepler.gl', 'Tailwind CSS', 'Vite'],
    links: { live: 'https://city-pulse-lilac.vercel.app', github: 'https://github.com/bipinjr/City-Pulse' },
  },
  {
    slug: 'interactup-reimagined',
    shot: '/images/projects/interactup-reimagined.webp',
    name: 'InteractUp, reimagined',
    short: 'InteractUp',
    line: 'startup',
    featured: false,
    event: 'Hackathon',
    problem: 'A hackathon round asked teams to reimagine the InteractUp website.',
    built:
      'A multi-page redesign with a canvas audience on the home page, flip books, a speaker booth that listens with speech recognition, a program finder and a budget estimator. Built to respect reduced-motion settings.',
    stack: ['React', 'TypeScript', 'Vite', 'Tailwind CSS'],
    links: { live: 'https://interactup-reimagined-jr.vercel.app', github: 'https://github.com/bipinjr/interactup-reimagined' },
  },
  {
    slug: 'air-pen',
    shot: '/images/projects/air-pen.webp',
    name: 'Air Pen',
    short: 'Air Pen',
    line: 'startup',
    featured: false,
    problem: 'Writing on a projector usually needs a smart board.',
    built:
      'Write in the air with your index finger: the webcam tracks the fingertip with MediaPipe Hands and the browser draws the ink. Tidies words with handwriting recognition, works with a real pen too, and can be lined up with a projector.',
    stack: ['JavaScript', 'MediaPipe Hands'],
    links: { live: 'https://air-penjr.vercel.app', github: 'https://github.com/bipinjr/Air-Pen' },
  },
  {
    slug: 'command-the-future',
    shot: '/images/projects/command-the-future.webp',
    name: 'Command the Future',
    short: 'Voice 3D world',
    line: 'startup',
    featured: false,
    problem: 'Students learn how AI understands language faster when they can play with it.',
    built:
      'A 3D world you control by voice with an AI co-pilot called NOVA: three levels of missions, a speed challenge and free play, all through spoken commands in plain English. Built for an expo.',
    stack: ['JavaScript'],
    links: { live: 'https://3d-world-voice-agent.vercel.app', github: 'https://github.com/bipinjr/3D-World-Voice-Agent' },
  },
  {
    slug: 'fdp-certificate-automation',
    name: 'FDP certificate automation',
    short: 'Certificates',
    line: 'local',
    featured: false,
    problem: 'Making and emailing a certificate for every participant by hand is slow.',
    built:
      'An n8n workflow that reads participants from a sheet, overlays each name on a certificate PDF with Python (PyMuPDF), and emails it automatically. Used for a real faculty development programme.',
    stack: ['n8n', 'Python', 'PyMuPDF'],
    links: {},
  },
  {
    slug: 'reliefready',
    name: 'ReliefReady',
    short: 'ReliefReady',
    line: 'startup',
    featured: false,
    event: 'Hackathon',
    problem: 'After a disaster, people do not know which relief schemes they qualify for, often with no network.',
    built: 'An app that works offline after a disaster and uses AI to check which relief schemes a person qualifies for.',
    stack: ['React Native', 'FastAPI', 'Supabase', 'Groq API'],
    links: {},
  },
  {
    slug: 'vibeshield',
    name: 'VibeShield',
    short: 'VibeShield',
    line: 'startup',
    featured: false,
    event: 'Buildathon',
    problem: 'AI-generated code can carry security problems nobody reviewed.',
    built: 'A security copilot concept for AI-generated code.',
    stack: [],
    links: {},
  },
]

export const bySlug = (slug?: string) => projects.find((p) => p.slug === slug)

if (import.meta.env.DEV && new Set(projects.map((p) => p.slug)).size !== projects.length) {
  throw new Error('projects.ts: two projects share a slug')
}
