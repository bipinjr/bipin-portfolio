// Your details. Anything left as null shows on the site as a clearly marked placeholder
// (never as a broken link). Fill these in and the real buttons appear.

export const profile = {
  name: 'Bipin A',
  role: 'BCA student and full-stack developer building web apps, AI tools and automations',
  focus: 'Focus and skills: full-stack development with React, TypeScript, Tailwind CSS and Supabase, plus Python, FastAPI, machine learning and cloud.',
  city: 'Bengaluru',
  education: "BCA, K.L.E. Society's S. Nijalingappa College, Bengaluru (August 2024 to present)",
  availability: 'Open to freelance projects and part-time roles, remote, for clients in India and abroad',
  github: 'https://github.com/bipinjr',
  email: 'anthonybipin23@gmail.com' as string | null,
  whatsapp: '919108316234' as string | null, // digits only, with country code
  linkedin: 'https://www.linkedin.com/in/bipinjr' as string | null,
  linkedinFollowers: 790, // rounded down from the profile (791 on 20 Dec 2026)
  resume: '/resume.pdf' as string | null, // the file is public/resume.pdf
  photo: '/images/bipin-a.jpg' as string | null,
  otherNames: 'Bipin Anthony, bipinjr',
  // The one description used across the site and its search data. Keep it in step with LinkedIn About.
  bio: "Bipin A (Bipin Anthony, bipinjr) is a BCA student (2024–2027) at K.L.E. Society's S. Nijalingappa College in Bengaluru, Karnataka, and a freelance full-stack and AI developer. He builds web apps and AI tools with React, TypeScript, Supabase, Python and FastAPI, and is a College Ambassador for Techfest, IIT Bombay.",
}

// Internships, newest first. Details and photos of each are on the My story page.
export const internships: { org: string; role: string | null; dates: string | null }[] = [
  { org: 'Elythra Edufyi Tech Solutions', role: 'Career Oriented Training and Internship Program', dates: 'Jul to Oct 2026' },
  { org: 'CodeAlpha', role: 'Machine learning intern', dates: 'Feb to Mar 2026' },
  { org: 'SkillCraft Technology', role: 'Full-stack web development intern', dates: 'Nov 2025' },
  { org: 'InternPe', role: 'AI/ML intern', dates: 'Oct to Nov 2025' },
  { org: 'Future Interns', role: 'Full-stack web development intern', dates: 'Oct to Nov 2025' },
  { org: 'StaxTech', role: 'Internship trainee', dates: 'Sep 2025' },
]

export type Photo = { src: string; alt: string }

// Hackathon wins, from LinkedIn. Shown at the top of the About page as photo cards.
// photos: the first one is the cover; url: the LinkedIn post.
export type Achievement = { title: string; event: string; date: string; detail: string; photos: Photo[]; url: string }
export const achievements: Achievement[] = [
  {
    title: '1st place and Project Excellence Award',
    event: 'Tech Anveshanam',
    date: 'Oct 2026',
    detail: "BCA Department, K.L.E. Society's S. Nijalingappa College, Bengaluru, for the cybersecurity project Scam Decoder. It explains every trick in a scam message, call or screenshot, in 9 Indian languages.",
    photos: [
      { src: '/images/linkedin/tech-anveshanam.webp', alt: 'Bipin A and his team holding their Tech Anveshanam certificates on stage at KLE SNC' },
      { src: '/images/linkedin/tech-anveshanam-2.webp', alt: 'The Tech Anveshanam winners with the judges in front of the event poster' },
    ],
    url: 'https://www.linkedin.com/posts/bipinjr_techanveshanam-klesnc-cybersecurity-activity-7519812556165865472-RW4A',
  },
  {
    title: 'Best Technical Implementation',
    event: 'Colossus 3.0',
    date: 'Nov 2026',
    detail: 'National-level 24-hour hackathon at Dr. Ambedkar Institute of Technology, Bengaluru. Team Zenith built DECODR in the cybersecurity track. 70 teams reached the final, out of 2,500+ registrations.',
    photos: [
      { src: '/images/linkedin/colossus.webp', alt: 'Team Zenith receiving the Best Technical Implementation award on stage at Dr. AIT, Bengaluru' },
      { src: '/images/linkedin/colossus-stage.webp', alt: 'The Colossus 3.0 banner on stage at Dr. Ambedkar Institute of Technology' },
    ],
    url: 'https://www.linkedin.com/posts/bipinjr_hackathon-colossus3-drait-activity-7537713331906748416-qdtl',
  },
  {
    title: '1st place',
    event: 'ABBS Bangalore Autonomous Hackathon',
    date: 'Feb 2026',
    detail: 'With RESQ, a street-animal rescue platform: photo and map reports for citizens, case dashboards for NGOs, clinic maps and adoption tracking. Built with React, Supabase and Leaflet.',
    photos: [
      { src: '/images/linkedin/resq.webp', alt: 'The Regalia 2026 hackathon winner trophy next to the 1st place certificate' },
      { src: '/images/linkedin/resq-demo.webp', alt: 'RESQ open on a laptop during the demo round' },
    ],
    url: 'https://www.linkedin.com/posts/bipinjr_hackathonwin-animalrescue-activity-7433535700387647488-yS4r',
  },
  {
    title: 'Runner-up',
    event: 'Live Deploy Race',
    date: 'Nov 2026',
    detail: 'At VYBE 2K26, in a team of two: build a working website and put it live, against the clock.',
    photos: [{ src: '/images/linkedin/live-deploy.webp', alt: 'Bipin A and his teammate with the runner-up trophy and certificates at VYBE 2K26' }],
    url: 'https://www.linkedin.com/posts/manasa-v-227075376_livedeployrace-runnerup-teamwork-activity-7524874556617080832-Xu3W',
  },
  {
    title: 'Runner-up',
    event: 'Imarticus Datathon 2026',
    date: 'Nov 2026',
    detail: "Run by KLE SNC's Department of Computer Applications with Imarticus Learning, over four rounds: an aptitude test, a data quiz, data visualisation and a business pitch.",
    photos: [{ src: '/images/linkedin/datathon.webp', alt: 'The Datathon 2026 prize winners with their certificates at KLE SNC' }],
    url: 'https://www.linkedin.com/posts/lohithl_datathon2026-imarticus-datascience-ugcPost-7523797917229375489-C-rL',
  },
]

// Hackathons I ran, built at or travelled to. Shown on the About page.
export const moments: { title: string; line: string; date: string; photos: Photo[]; url: string }[] = [
  {
    title: 'Tech Lead, HackMarch 2.0',
    line: "Led the tech team for KLE SNC's BCA and MCA hackathon on Agentic AI (28 Mar 2026), and built and ran its site, klesnc.online: registrations and live updates.",
    date: 'Mar 2026',
    photos: [
      { src: '/images/linkedin/hackmarch.webp', alt: 'Students crowding the registration desk at HackMarch 2.0, KLE SNC' },
      { src: '/images/linkedin/hackmarch-stage.webp', alt: 'Organisers and winners on stage under the HackMarch 2.0 screen' },
    ],
    url: 'https://www.linkedin.com/posts/bipinjr_hackmarch2-techlead-webdevelopment-activity-7454400489263222784-fmLy',
  },
  {
    title: "Jain University's national hackathon",
    line: 'Team BuildCrew ranked 28th in the online screening, then built KrishiDrishti 3.0 and PestGuard on 4 Apr: an AI assistant for crop monitoring and pest detection.',
    date: 'Apr 2026',
    photos: [{ src: '/images/linkedin/jain-hackathon.webp', alt: 'Bipin A with his teammates at table 13 at the Jain University hackathon' }],
    url: 'https://www.linkedin.com/posts/bipinjr_webdevelopment-klesnc-agritech-activity-7454410583568924672-F_uj',
  },
  {
    title: "HACK MALENADU'26",
    line: 'A 24-hour national innovation sprint at PESITM, Shivamogga, with 2,356 registered participants.',
    date: 'Apr 2026',
    photos: [
      { src: '/images/linkedin/hack-malenadu.webp', alt: "Bipin A's team building on laptops through the night at HACK MALENADU'26" },
      { src: '/images/linkedin/hack-malenadu-2.webp', alt: "Teams at work on their laptops in the hall at HACK MALENADU'26" },
    ],
    url: 'https://www.linkedin.com/posts/bipinjr_hackmalenadu-hackathon-pesitm-activity-7454434933147631616-NA_8',
  },
]

// Roles outside internships and hackathons, newest first.
export const leadership: { role: string; org: string; dates: string }[] = [
  { role: 'Campus Ambassador (Campus Lead)', org: 'Code-A-Nova, for KLE BCA Rajajinagar', dates: 'Oct 2026 to now' },
  { role: 'College Ambassador', org: 'Techfest, IIT Bombay', dates: 'Jul 2026 to now' },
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

// LinkedIn posts that are not shown anywhere else on the site, newest first.
export const linkedinPosts: { date: string; title: string; line: string; url: string }[] = [
  {
    date: 'Sep 2026',
    title: 'Built and deployed an AI agent in a 2-day workshop',
    line: 'A LangChain agent on Groq behind a FastAPI REST API, packaged with Docker and deployed to Vercel, Render and Railway.',
    url: 'https://www.linkedin.com/posts/bipinjr_github-bipinjrdockerrworkshop-a-docker-activity-7510377788911136768-uCtC',
  },
  {
    date: 'May 2026',
    title: 'Celonis Student Day, Bengaluru',
    line: 'Went with two classmates and our faculty mentor to learn how process intelligence helps companies put AI to work.',
    url: 'https://www.linkedin.com/posts/bipinjr_celonis-processintelligence-pidaybengaluru-activity-7461027625646407680-Ltjg',
  },
  {
    date: 'Nov 2025',
    title: 'AI Agents course by Kaggle and Google',
    line: 'Notes from the sessions on agent tools, the Model Context Protocol (MCP) and production-ready agents.',
    url: 'https://www.linkedin.com/posts/bipinjr_aiagents-machinelearning-artificialintelligence-activity-7394928113668993024-7vtV',
  },
]

// Certificates. image: a picture of the certificate (public/images/certificates), url: where it can be checked.
export const certifications: { title: string; issuer: string; date?: string; image?: string; url?: string }[] = [
  {
    title: 'Software Engineering Job Simulation',
    issuer: 'J.P. Morgan, on Forage',
    date: 'Oct 2025',
    image: '/images/certificates/forage-jpmorgan.webp',
    url: 'https://www.theforage.com/completion-certificates/Sj7temL583QAYpHXD/E6McHJDKsQYh79moz_Sj7temL583QAYpHXD_68ca62b10b0b9899832608f7_1761801366350_completion_certificate.pdf',
  },
  {
    title: 'Developer and Technology Job Simulation',
    issuer: 'Accenture UK, on Forage',
    date: 'Nov 2025',
    image: '/images/certificates/forage-accenture.webp',
    url: 'https://www.theforage.com/completion-certificates/ovyvuqqNRQKBjNxbj/3xnZEj9kfpoQKW885_ovyvuqqNRQKBjNxbj_68ca62b10b0b9899832608f7_1762697391698_completion_certificate.pdf',
  },
  {
    title: 'Technology Job Simulation',
    issuer: 'Deloitte Australia, on Forage',
    date: 'Nov 2025',
    image: '/images/certificates/forage-deloitte.webp',
    url: 'https://www.theforage.com/completion-certificates/9PBTqmSxAf6zZTseP/udmxiyHeqYQLkTPvf_9PBTqmSxAf6zZTseP_68ca62b10b0b9899832608f7_1762006559764_completion_certificate.pdf',
  },
  {
    title: 'Software Engineering Job Simulation',
    issuer: 'Electronic Arts, on Forage',
    date: 'Nov 2025',
    image: '/images/certificates/forage-ea.webp',
    url: 'https://www.theforage.com/completion-certificates/j43dGscQHtJJ57N54/a77WE3de8qrxWferQ_j43dGscQHtJJ57N54_68ca62b10b0b9899832608f7_1762071171620_completion_certificate.pdf',
  },
  {
    title: 'GenAI Powered Data Analytics Job Simulation',
    issuer: 'Tata, on Forage',
    date: 'Oct 2025',
    image: '/images/certificates/forage-tata.webp',
    url: 'https://www.theforage.com/completion-certificates/ifobHAoMjQs9s6bKS/gMTdCXwDdLYoXZ3wG_ifobHAoMjQs9s6bKS_68ca62b10b0b9899832608f7_1761798871137_completion_certificate.pdf',
  },
  {
    title: 'Artificial Intelligence Fundamentals',
    issuer: 'IBM',
    date: 'Sep 2025',
    image: '/images/certificates/ibm-ai-fundamentals.webp',
    url: 'https://www.credly.com/badges/dacbf06c-d8a6-423a-8f24-959b654598e2/public_url',
  },
  { title: 'Generative AI Mastermind', issuer: 'Outskill', date: 'Nov 2025' },
  {
    title: 'Cybersecurity Fundamentals',
    issuer: 'IBM SkillsBuild',
    date: 'Sep 2026',
    image: '/images/certificates/ibm-cybersecurity.webp',
    url: 'https://www.credly.com/badges/1962598d-5c95-432d-9bbd-8f6c2ae21b87',
  },
  {
    title: 'Threat Intelligence and Hunting',
    issuer: 'IBM SkillsBuild',
    date: 'Sep 2026',
    image: '/images/certificates/ibm-threat-intelligence.webp',
    url: 'https://www.credly.com/badges/24b81887-40c2-44b7-a3ce-9ad7a49fcea0',
  },
  {
    title: 'AI Literacy',
    issuer: 'IBM SkillsBuild',
    date: 'Sep 2026',
    image: '/images/certificates/ibm-ai-literacy.webp',
    url: 'https://www.credly.com/go/koF3XP41',
  },
  {
    title: 'Get started with Microsoft Copilot',
    issuer: 'Microsoft Learn',
    date: 'Sep 2025',
    image: '/images/certificates/microsoft-copilot.webp',
  },
  {
    title: 'Explore Generative AI',
    issuer: 'Microsoft Learn',
    date: 'Sep 2025',
    image: '/images/certificates/microsoft-generative-ai.webp',
  },
  {
    title: 'Generative AI and ChatGPT',
    issuer: 'GeeksforGeeks',
    image: '/images/certificates/geeksforgeeks-genai.webp',
    url: 'https://media.geeksforgeeks.org/courses/certificates/90d7318e86c97344fa84ab42bb9aad16.pdf',
  },
  { title: 'Introduction to Generative AI Studio', issuer: 'Google Cloud and Simplilearn' },
  { title: 'Introduction to Prompt Engineering with GitHub Copilot', issuer: 'Microsoft and Simplilearn' },
  {
    title: 'Agentic Automation Developer Associate',
    issuer: 'UiPath',
    date: 'Sep 2025',
    image: '/images/certificates/uipath.webp',
  },
  {
    title: "From Relational Model (SQL) to MongoDB's Document Model",
    issuer: 'MongoDB',
    date: 'Oct 2025',
    image: '/images/certificates/mongodb-sql.webp',
    url: 'https://www.credly.com/badges/8769c9e4-bcb2-40ae-a54f-9ab31b7e6a3f',
  },
  {
    title: 'Process Mining Fundamentals',
    issuer: 'Celonis',
    date: 'Sep 2024',
    image: '/images/certificates/celonis.webp',
    url: 'https://www.credly.com/badges/0a3de8d7-7fc5-4382-9104-39ca74dd71a5',
  },
  {
    title: 'Power BI Beginner to Pro Workshop',
    issuer: 'Pragmatic Works',
    date: 'Mar 2025',
    image: '/images/certificates/power-bi.webp',
  },
  { title: 'Problem Solving and Innovation', issuer: 'Wadhwani Foundation' },
]

// Hackathons where I took part and got a participation certificate.
export const participation = [
  'Solution Challenge 2026, Build with AI (Hack2skill)',
  "Hack-Your-Way at Envisage'26 (IIC TMSL)",
  'Aether HackConquest, idea round (TCET Mumbai)',
  'HackDevengers 1.0 (Devengers)',
]

// Open source. merged: my pull requests to other people's projects that were merged. Add a line when one lands; the count follows.
export const openSource: {
  badge: { src: string; alt: string }
  merged: { project: string; about: string; repo: string; prs: { n: number; title: string }[] }[]
  programs: { name: string; note: string; url?: string }[]
  achievements: string[]
  achievementsUrl: string
} = {
  badge: { src: '/images/certificates/swoc-season-7.webp', alt: 'Social Winter of Code Season 7 contributor badge for Bipin A' },
  merged: [
    {
      project: 'mininterface',
      about: 'CZ.NIC. A Python toolkit for command-line, terminal and desktop dialogs.',
      repo: 'https://github.com/CZ-NIC/mininterface',
      prs: [
        { n: 62, title: 'Enter selects a radio option before it submits' },
        { n: 63, title: 'Tests use a temporary file, not the system log' },
      ],
    },
    {
      project: 'Kenri',
      about: 'A public benefits directory with private eligibility checks.',
      repo: 'https://github.com/SynthReaper/Kenri',
      prs: [
        { n: 337, title: 'Empty rulepacks are skipped' },
        { n: 338, title: 'Private keys are refused where a public key belongs' },
        { n: 339, title: 'Caller inputs cannot change the evaluation date' },
        { n: 340, title: 'The mock claim provider refuses a bad scope or expiry' },
      ],
    },
  ],
  programs: [
    { name: 'Social Winter of Code, Season 7', note: 'Contributor' },
    { name: 'Winter of Code Social 2026', note: 'Contributor' },
    { name: 'ELUSOC 2026, EduLinkUp Summer of Code', note: 'Accepted contributor', url: 'https://www.linkedin.com/posts/bipinjr_elusoc-elusoc2026-summerofcode-share-7459611274549682177--5mp/' },
  ],
  achievements: ['Pull Shark x2', 'Quickdraw', 'YOLO'],
  achievementsUrl: 'https://github.com/bipinjr?tab=achievements',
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
export type Offer = { id: string; label: string; line: 'startup' | 'local'; title: string; usedFor: string; who: string; preview: string | null; still?: string }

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
    still: '/images/projects/hackmarch.webp', // shown while the live site loads, and on phones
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
    still: '/images/projects/skillmatch-ai.webp',
    preview: 'https://skillmatch-ai-assistantt.vercel.app', // the real site. Sample copy also exists at /demos/ai-screening/index.html
  },
  {
    id: 'mvp',
    label: 'MVP build',
    line: 'startup',
    title: 'Launch the first version of your product',
    usedFor: 'A first working version of your product: the screens, the API and the database, live on the internet.',
    who: 'founders with an idea to test',
    still: '/images/projects/scamdecoder.webp',
    preview: null,
  },
]

// "My story": college and internships, newest first. The big year on the left follows the entry in view.
// certificate: a picture of the certificate or letter for that internship.
export type StoryItem = { year: string; range: string; title: string; org: string; points: string[]; certificate?: Photo }
export const story: StoryItem[] = [
  {
    year: '2026',
    range: 'Jul to Oct 2026',
    title: 'Career Oriented Training and Internship Program',
    org: 'Elythra Edufyi Tech Solutions',
    points: ['Joined in July 2026 to grow as a full-stack and AI/ML developer.', "Finished the program's AI course in October 2026."],
  },
  {
    year: '2026',
    range: 'Feb to Mar 2026',
    title: 'Machine learning intern',
    org: 'CodeAlpha · Remote',
    points: [
      'Credit scoring model with Logistic Regression, Decision Tree and Random Forest classifiers.',
      'Handwritten digit recognition with a CNN in TensorFlow and Keras: over 98% accuracy on MNIST.',
      'Emotion recognition from speech: a CNN-LSTM model that tells apart 6 emotions from MFCC features.',
    ],
    certificate: { src: '/images/certificates/codealpha.webp', alt: 'CodeAlpha certificate of completion for the Machine Learning internship, 20 Feb to 20 Mar 2026' },
  },
  {
    year: '2025',
    range: 'Nov 2025',
    title: 'Full-stack web development intern',
    org: 'SkillCraft Technology · Remote',
    points: ['A 15-day internship.', 'Built a task manager with JWT sign-in and a REST API in Node.js and Express.', 'Left with a letter of recommendation.'],
    certificate: { src: '/images/certificates/skillcraft.webp', alt: 'SkillCraft Technology certificate of completion for a 15-day Full-Stack Web Development internship' },
  },
  {
    year: '2025',
    range: 'Oct to Nov 2025',
    title: 'AI/ML intern',
    org: 'InternPe · Remote',
    points: ['Built machine learning models for cancer diagnosis, car price prediction and IPL winning team prediction.'],
    certificate: { src: '/images/certificates/internpe.webp', alt: 'InternPe internship completion certificate, AI/ML, 20 Oct to 16 Nov 2025' },
  },
  {
    year: '2025',
    range: 'Oct to Nov 2025',
    title: 'Full-stack web development intern',
    org: 'Future Interns · Remote',
    points: [
      'A one-month internship: a portfolio site, TechStore (a small online shop in plain JavaScript) and an AI-made rebrand of the Nike website in Next.js.',
      'Recognised for outstanding performance, with a letter of recommendation.',
    ],
    certificate: { src: '/images/certificates/future-interns.webp', alt: 'Future Interns letter of recommendation for the Full Stack Web Development internship' },
  },
  {
    year: '2025',
    range: 'Sep 2025',
    title: 'Internship trainee',
    org: 'StaxTech',
    points: [],
  },
  {
    year: '2024',
    range: 'Aug 2024 to now',
    title: 'BCA, Computer Applications',
    org: "K.L.E. Society's S. Nijalingappa College, Bengaluru",
    points: ['Full-stack, AI/ML and cloud.', 'Due to finish in October 2027.'],
  },
  {
    year: '2022',
    range: 'Jul 2022 to Mar 2024',
    title: 'Pre-University (CSBA)',
    org: "K.L.E. Society's S. Nijalingappa College, Bengaluru",
    points: ['Where the code started.'],
  },
]
