// Your details. Anything left as null shows on the site as a clearly marked placeholder
// (never as a broken link). Fill these in and the real buttons appear.

export const profile = {
  name: 'Bipin A',
  role: 'Full-stack developer building web apps, AI features and automations',
  city: 'Bengaluru',
  education: "BCA, K.L.E. Society's S. Nijalingappa College, Bengaluru (June 2024 to present)",
  availability: 'Open to freelance projects and part-time roles, remote, for clients in India and abroad',
  github: 'https://github.com/bipinjr',
  email: 'anthonybipin23@gmail.com' as string | null,
  whatsapp: '919108316234' as string | null, // digits only, with country code
  linkedin: 'https://www.linkedin.com/in/bipinjr' as string | null,
  linkedinFollowers: 790, // rounded down from the profile (791 on 20 Dec 2026)
  resume: '/resume.pdf' as string | null, // the file is public/resume.pdf
  photo: '/images/bipin-a.jpg' as string | null,
  otherNames: 'Bipin Anthony, bipinjr',
}

export const internships: { org: string; role: string | null; dates: string | null }[] = [
  { org: 'Edufyi Tech Solutions', role: 'AI/ML engineering intern', dates: 'Jul to Oct 2026' },
  { org: 'CodeAlpha', role: 'AI/ML engineering intern', dates: 'Feb to Mar 2026' },
  { org: 'InternPe', role: 'AI/ML engineering intern', dates: 'Oct to Nov 2025' },
  { org: 'SkillCraft Technology', role: 'Full-stack development intern', dates: 'Oct to Nov 2025' },
  { org: 'StaxTech', role: 'Full-stack development intern', dates: 'Oct to Nov 2025' },
  { org: 'Future Interns', role: 'Full-stack development intern', dates: 'Oct to Nov 2025' },
]

// From the resume and LinkedIn. Shown at the top of the About page as photo cards.
// image: a photo from the LinkedIn post (public/images/linkedin), url: that post.
export type Achievement = { title: string; event: string; date: string; detail: string; image?: string; alt?: string; url?: string }
export const achievements: Achievement[] = [
  {
    title: '1st place and Project Excellence Award',
    event: 'Tech Anveshanam',
    date: 'Oct 2026',
    detail: "BCA Department, K.L.E. Society's S. Nijalingappa College, Bengaluru, for the cybersecurity project Scam Decoder. It explains every trick in a scam message, call or screenshot, in 9 Indian languages.",
    image: '/images/linkedin/tech-anveshanam.webp',
    alt: 'Bipin A and his team holding their Tech Anveshanam certificates on stage at KLE SNC',
    url: 'https://www.linkedin.com/posts/bipinjr_techanveshanam-klesnc-cybersecurity-activity-7519812556165865472-RW4A',
  },
  {
    title: 'Best Technical Implementation',
    event: 'Colossus 3.0',
    date: 'Nov 2026',
    detail: 'National-level 24-hour hackathon at Dr. Ambedkar Institute of Technology, Bengaluru. Team Zenith built DECODR, an Android app, in the cybersecurity track: 70 finalist teams from 2,500+ registrations.',
    image: '/images/linkedin/colossus.webp',
    alt: 'Team Zenith receiving the Best Technical Implementation award on stage at Dr. AIT, Bengaluru',
    url: 'https://www.linkedin.com/posts/bipinjr_hackathon-colossus3-drait-activity-7537713331906748416-qdtl',
  },
  {
    title: '1st place',
    event: 'ABBS Bangalore Autonomous Hackathon',
    date: 'Feb 2026',
    detail: 'With RESQ, a street-animal rescue platform: photo and map reports for citizens, case dashboards for NGOs, clinic maps and adoption tracking. Built with React, Supabase and Leaflet.',
    image: '/images/linkedin/resq.webp',
    alt: 'The Regalia 2026 hackathon winner trophy next to the 1st place certificate',
    url: 'https://www.linkedin.com/posts/bipinjr_hackathonwin-animalrescue-activity-7433535700387647488-yS4r',
  },
  {
    title: 'Runner-up',
    event: 'Live Deploy Race',
    date: 'Nov 2026',
    detail: 'In a team of two: build and ship a working app live, against the clock.',
    url: 'https://www.linkedin.com/posts/manasa-v-227075376_livedeployrace-runnerup-teamwork-activity-7524874556617080832-Xu3W',
  },
  {
    title: 'Runner-up',
    event: 'Imarticus Datathon 2026',
    date: 'Nov 2026',
    detail: "Run by KLE SNC's Computer Applications department with Imarticus Learning: aptitude, a data quiz, visualisation and a business pitch.",
    url: 'https://www.linkedin.com/posts/lohithl_datathon2026-imarticus-datascience-ugcPost-7523797917229375489-C-rL',
  },
]

// Photos from hackathons and events I took part in or ran. Shown on the About page.
export const moments: { title: string; line: string; date: string; image: string; alt: string; url: string }[] = [
  {
    title: 'Tech Lead, HackMarch 2.0',
    line: "Built and ran klesnc.online for KLE SNC's BCA and MCA hackathon: registrations and live updates.",
    date: 'Mar 2026',
    image: '/images/linkedin/hackmarch.webp',
    alt: 'Students crowding the registration desk at HackMarch 2.0, KLE SNC',
    url: 'https://www.linkedin.com/posts/bipinjr_hackmarch2-techlead-webdevelopment-activity-7454400489263222784-fmLy',
  },
  {
    title: "Jain University's national hackathon",
    line: 'KrishiDrishti 3.0 and PestGuard, an AI assistant for crop monitoring and pest detection.',
    date: 'Apr 2026',
    image: '/images/linkedin/jain-hackathon.webp',
    alt: 'Bipin A with his teammates at table 13 at the Jain University hackathon',
    url: 'https://www.linkedin.com/posts/bipinjr_webdevelopment-klesnc-agritech-activity-7454410583568924672-F_uj',
  },
  {
    title: "HACK MALENADU'26",
    line: 'A 24-hour national innovation sprint at PESITM, Shivamogga, with 2,356 registered participants.',
    date: 'Apr 2026',
    image: '/images/linkedin/hack-malenadu.webp',
    alt: "Bipin A's team building on laptops through the night at HACK MALENADU'26",
    url: 'https://www.linkedin.com/posts/bipinjr_hackmalenadu-hackathon-pesitm-activity-7454434933147631616-NA_8',
  },
]

// Roles outside internships, newest first.
export const leadership: { role: string; org: string; dates: string }[] = [
  { role: 'Campus Ambassador', org: 'Techfest, IIT Bombay', dates: 'Jul 2026 to now' },
  { role: 'Campus Ambassador (Campus Lead)', org: 'Code-A-Nova, for KLE BCA Rajajinagar', dates: 'Oct 2026 to now' },
  { role: 'Tech Lead', org: "HackMarch 2.0, KLE SNC's BCA and MCA hackathon", dates: 'Mar 2026' },
  { role: 'Speaker', org: 'Student Development Program at KLE SNC: sessions for juniors on research papers, Git and GitHub, and hackathons', dates: '' },
]

export const research: { title: string; detail: string; image?: string; url?: string }[] = [
  {
    title: 'Pattern of an AI Playwright',
    image: '/images/linkedin/research-paper.webp',
    url: 'https://www.linkedin.com/posts/bipinjr_research-ai-llms-activity-7537715730922758144-LfC2',
    detail: "Co-authored with Manoj Bharadwaj. Presented at the National Level Students' Conference, St. Francis College, Bengaluru (Oct 2026), and published in its proceedings (ISBN 978-93-47490-03-3). We gave Claude, ChatGPT, Gemini and Perplexity the same prompt across six genres and matched the 24 stories to classic structures: genre decided the structure more than the model did.",
  },
]

// Posts from my LinkedIn, newest first. Shown on the About page under "From LinkedIn".
// repost: someone else's post about my work that I reposted.
export const linkedinPosts: { date: string; title: string; line: string; url: string; repost?: boolean }[] = [
  {
    date: 'Dec 2026',
    title: 'Contributor, Winter of Code Social 2026',
    line: 'Accepted to contribute to open-source projects over the next few weeks, mostly in TypeScript.',
    url: 'https://www.linkedin.com/posts/bipinjr_winterofcodesocial-wocs-opensource-activity-7539862141684846592-OYhw',
  },
  {
    date: 'Dec 2026',
    title: 'Research paper published',
    line: '"Pattern of an AI Playwright" is out in the St. Francis College conference proceedings.',
    url: 'https://www.linkedin.com/posts/bipinjr_research-ai-llms-activity-7537715730922758144-LfC2',
  },
  {
    date: 'Dec 2026',
    title: 'Best Technical Implementation at Colossus 3.0',
    line: 'Team Zenith built DECODR, an Android app, in 24 hours at Dr. AIT, Bengaluru.',
    url: 'https://www.linkedin.com/posts/bipinjr_hackathon-colossus3-drait-activity-7537713331906748416-qdtl',
  },
  {
    date: "Nov 2026",
    title: "Runner-up, Live Deploy Race",
    line: "My teammate's post on our runner-up finish as a team of two.",
    url: "https://www.linkedin.com/posts/manasa-v-227075376_livedeployrace-runnerup-teamwork-activity-7524874556617080832-Xu3W",
    repost: true,
  },
  {
    date: "Nov 2026",
    title: "Runner-up, Imarticus Datathon 2026",
    line: "The runner-up team at the datathon run by KLE SNC's Computer Applications department with Imarticus Learning: aptitude, a data quiz, visualisation and a business pitch.",
    url: "https://www.linkedin.com/posts/lohithl_datathon2026-imarticus-datascience-ugcPost-7523797917229375489-C-rL",
    repost: true,
  },
  {
    date: "Oct 2026",
    title: "KLE BCA project showcase",
    line: "The guest judge's post on the BCA project showcase, tagging me and my team.",
    url: "https://www.linkedin.com/posts/ugcPost-7520358487315439616-tDuX",
    repost: true,
  },
  {
    date: 'Oct 2026',
    title: '1st place at Tech Anveshanam',
    line: 'Scam Decoder won the Project Excellence Award: it explains every trick in a scam message, call or screenshot, in 9 Indian languages.',
    url: 'https://www.linkedin.com/posts/bipinjr_techanveshanam-klesnc-cybersecurity-activity-7519812556165865472-RW4A',
  },
  {
    date: 'Oct 2026',
    title: 'Campus Ambassador for Code-A-Nova',
    line: 'Campus lead for KLE BCA, Rajajinagar, helping students find internships and hackathons.',
    url: 'https://www.linkedin.com/posts/bipinjr_id-activity-7511459591264677888-U5hz',
  },
  {
    date: 'Sep 2026',
    title: 'Built and deployed an AI agent in a 2-day workshop',
    line: 'A LangChain agent on Groq behind a FastAPI REST API, packaged with Docker and deployed to Vercel, Render and Railway.',
    url: 'https://www.linkedin.com/posts/bipinjr_github-bipinjrdockerrworkshop-a-docker-activity-7510377788911136768-uCtC',
  },
  {
    date: "May 2026",
    title: "Celonis Student Day, Bengaluru",
    line: "My faculty mentor's post on our visit to learn about process intelligence on the Celonis platform.",
    url: "https://www.linkedin.com/posts/vibhadesaiweb_from-classrooms-to-industry-exposure-happy-ugcPost-7462724602629357569-Kf3g",
    repost: true,
  },
  {
    date: 'Apr 2026',
    title: 'Tech Lead for HackMarch 2.0',
    line: "Built and ran klesnc.online, the official site for KLE SNC's BCA and MCA hackathon: registrations and live updates.",
    url: 'https://www.linkedin.com/posts/bipinjr_hackmarch2-techlead-webdevelopment-activity-7454400489263222784-fmLy',
  },
  {
    date: 'Apr 2026',
    title: "Jain University's national hackathon",
    line: 'Represented KLE SNC with KrishiDrishti 3.0 and PestGuard, an AI assistant for crop monitoring and pest detection.',
    url: 'https://www.linkedin.com/posts/bipinjr_webdevelopment-klesnc-agritech-activity-7454410583568924672-F_uj',
  },
  {
    date: 'Apr 2026',
    title: "HACK MALENADU'26",
    line: 'A 24-hour national innovation sprint at PESITM, Shivamogga, with 2,356 registered participants.',
    url: 'https://www.linkedin.com/posts/bipinjr_hackmalenadu-hackathon-pesitm-activity-7454434933147631616-NA_8',
  },
  {
    date: 'Feb 2026',
    title: '1st place at the ABBS Bangalore Autonomous Hackathon',
    line: 'RESQ helps citizens report street animals in need and lets NGOs pick up and track each case.',
    url: 'https://www.linkedin.com/posts/bipinjr_hackathonwin-animalrescue-activity-7433535700387647488-yS4r',
  },
  {
    date: 'Feb 2026',
    title: 'Emotion recognition from speech',
    line: 'A CNN-LSTM model that recognises 6 emotions from voice recordings, built during my CodeAlpha internship.',
    url: 'https://www.linkedin.com/posts/bipinjr_google-colab-activity-7432438802180296704-ules',
  },
]

export const certifications = [
  'Cybersecurity Fundamentals, IBM SkillsBuild',
  'Threat Intelligence and Hunting, IBM SkillsBuild',
  'AI Fundamentals, IBM',
  'Generative AI and ChatGPT, GeeksforGeeks',
  'Generative AI Mastermind, Outskill',
  'Introduction to Generative AI Studio, Google Cloud and Simplilearn',
  'Introduction to Prompt Engineering with GitHub Copilot, Microsoft and Simplilearn',
  'AI course, Elythra Edufyi Tech Solutions',
  'UiPath Agentic Automation Developer Associate',
  "From Relational Model (SQL) to MongoDB's Document Model",
  'Celonis Process Mining Fundamentals',
  'Problem Solving and Innovation, Wadhwani Foundation',
  'Full Stack Web Development, Future Interns',
  'Software Engineering Virtual Experience (Forage): J.P. Morgan, Deloitte, Accenture, Tata, Electronic Arts',
  'Hackathon participation: Solution Challenge 2026 Build with AI (Hack2skill), Aether HackConquest (TCET Mumbai), HackDevengers 1.0',
]

export const openSource = {
  text: 'Accepted into ELUSOC 2026 (contributing to EduLink) and Winter of Code Social 2026.',
  link: null as string | null,
}

export const skills: Record<string, string[]> = {
  Languages: ['Python', 'JavaScript', 'TypeScript', 'Java', 'SQL', 'C', 'C++'],
  Frontend: ['React', 'Next.js', 'Angular', 'Tailwind CSS'],
  Backend: ['Node.js', 'Express.js', 'FastAPI', 'Spring', 'REST APIs', 'Webhooks'],
  AI: ['LLM integration', 'Prompt engineering', 'Speech-to-text', 'OCR', 'Scikit-learn', 'OpenCV'],
  'Data and cloud': ['PostgreSQL', 'Supabase', 'MongoDB', 'Vercel', 'Docker'],
  'Mobile and browser': ['Android', 'Chrome extensions'],
  Automation: ['n8n'],
}

export const services = {
  startup: {
    line: 'Startup line',
    who: 'For startups',
    stops: [
      { name: 'Full-stack features', detail: 'React, FastAPI and Supabase, from the screen to the database.' },
      { name: 'AI integrations', detail: 'LLM features, parsing and agents inside your product.' },
      { name: 'MVP builds', detail: 'A first version you can put in front of users.' },
    ],
  },
  local: {
    line: 'Local line',
    who: 'For local businesses',
    stops: [
      { name: 'Websites', detail: 'With WhatsApp booking and enquiries built in.' },
      { name: 'Automations', detail: 'Reminders and updates sent to your customers for you.' },
      { name: 'Google Business Profile', detail: 'Set up so people nearby can find you.' },
    ],
  },
} as const

export const whatsappLink = (message: string) =>
  profile.whatsapp ? `https://wa.me/${profile.whatsapp}?text=${encodeURIComponent(message)}` : null

// What I can build for you, shown on the home page and the Services page.
// Each one is a KIND of work, not a named project: a title, what it is used for, who it suits,
// and (optionally) a preview that plays in a small window to show the look.
// A preview starting with /demos/ is one of our own sample templates: visitors can scroll and click inside it.
// A preview that is an outside address is look-only and still shows that site's own name.
export type Offer = { id: string; label: string; line: 'startup' | 'local'; title: string; usedFor: string; who: string; preview: string | null }

export const offers: Offer[] = [
  {
    id: 'business-website',
    label: 'Business site',
    line: 'local',
    title: 'Take bookings through your website',
    usedFor: 'Brings in bookings and enquiries without a phone call. The form opens WhatsApp with the message already written.',
    who: 'academies, studios, clinics, shops',
    preview: 'https://gravity-dance-academy-five.vercel.app', // the real site. Sample copy also exists at /demos/business-website/index.html
  },
  {
    id: 'event-registration',
    label: 'Event sign-up',
    line: 'local',
    title: 'Run sign-ups and check-in for your event',
    usedFor: 'People register online, you mark who turned up at the door, and an admin screen shows the numbers as they come in.',
    who: 'college fests, hackathons, workshops',
    preview: 'https://klesnc.vercel.app', // the real site. Sample copy also exists at /demos/event-registration/index.html
  },
  {
    id: 'automation',
    label: 'Automations',
    line: 'local',
    title: 'Stop sending the same messages by hand',
    usedFor: 'Reminders, certificates and updates that reach your customers without anyone sending them by hand.',
    who: 'any business that sends the same messages again and again',
    preview: null,
  },
  {
    id: 'ai-tool',
    label: 'AI tool',
    line: 'startup',
    title: 'Give your users an AI tool that answers',
    usedFor: 'People send a message, a photo or a voice note and get a clear answer in their own language. Works on the web, WhatsApp and Telegram.',
    who: 'startups adding an AI feature',
    preview: 'https://scamdecoderjr.vercel.app', // the real site. Sample copy also exists at /demos/ai-tool/index.html
  },
  {
    id: 'ai-screening',
    label: 'AI screening',
    line: 'startup',
    title: 'Screen and rank applications with AI',
    usedFor: 'Upload a pile of documents and get them scored and ranked against what you are looking for, with the reasons.',
    who: 'hiring teams and anyone sorting applications',
    preview: 'https://skillmatch-ai-assistantt.vercel.app', // the real site. Sample copy also exists at /demos/ai-screening/index.html
  },
  {
    id: 'mvp',
    label: 'MVP build',
    line: 'startup',
    title: 'Launch the first version of your product',
    usedFor: 'A first working version of your product: the screens, the API and the database, live on the internet.',
    who: 'founders with an idea to test',
    preview: null,
  },
]

// "My story" on the home page, newest first. The big year on the left follows the entry in view.
export const story = [
  {
    year: '2026',
    range: 'Nov 2026',
    title: 'Best Technical Implementation',
    org: 'Colossus 3.0, a national 24-hour hackathon',
    points: ['Won on the cybersecurity track with an AI scam-detection platform.', '70 finalist teams, shortlisted from 2,500+ registrations.'],
  },
  {
    year: '2026',
    range: 'Oct 2025 to Oct 2026',
    title: 'AI/ML engineering intern',
    org: 'Edufyi Tech Solutions, CodeAlpha, InternPe · Remote',
    points: [
      'Built a speech emotion recognition pipeline and compared SVM, Random Forest and MLP classifiers across 7 emotion classes.',
      'Built handwritten character recognition with a CNN, plus credit scoring and medical prediction classifiers in Python.',
    ],
  },
  {
    year: '2025',
    range: 'Oct 2025 to Nov 2025',
    title: 'Full-stack development intern',
    org: 'SkillCraft Technology, StaxTech, Future Interns · Remote',
    points: ['Built a task management system with a structured REST API in Node.js and Express.', 'Delivered an e-commerce storefront with product listings, cart and checkout.'],
  },
  {
    year: '2024',
    range: 'Jun 2024 to now',
    title: 'BCA, Computer Applications',
    org: "K.L.E. Society's S. Nijalingappa College, Bengaluru",
    points: ['Full-stack, AI/ML and cloud.', 'Tech lead for the college event platform, with registration and face-recognition check-in.'],
  },
  {
    year: '2022',
    range: 'Jun 2022 to Mar 2024',
    title: 'Pre-University (CSBA)',
    org: "K.L.E. Society's S. Nijalingappa College, Bengaluru",
    points: ['Where the code started.'],
  },
]
