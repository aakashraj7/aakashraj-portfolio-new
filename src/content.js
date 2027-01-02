// All the words on the site live here. Edit this file to update the portfolio.
export const profile = {
  name: 'Aakashraj S',
  shortName: 'AAKASHRAJ',
  role: 'Full stack web developer',
  intro: 'IT student in Chennai who builds web apps people can actually use.',
  craft: 'I love designing website frontends, and I build them faster with AI instead of coding everything by hand.',
  email: 'aakashrajs1206@gmail.com',
  github: 'https://github.com/aakashraj7',
  linkedin: 'https://www.linkedin.com/in/aakashraj7',
}

export const about = {
  text: 'I am studying B.Tech Information Technology at Chennai Institute of Technology. I like taking a real problem, such as a failed payment or a messy stock register, and turning it into a working product. I have also shipped features on a live business system during my internship.',
  facts: [
    ['LeetCode', '450+ solved'],
    ['Internship', 'MERN stack'],
    ['Based in', 'Chennai'],
  ],
}

export const club = {
  role: 'Vice President',
  text: 'Celestius is a tech club at Chennai Institute of Technology (CIT). I help build its websites, with more on the way.',
  url: 'https://celestius.in',
  sites: [
    { domain: 'celestius.in', part: 'Frontend design' },
    { domain: 'promptverse.celestius.in', part: 'Frontend design' },
    { domain: 'loc.celestius.in', part: 'Contributor' },
  ],
}

export const skills = [
  { group: 'Languages', items: ['C++', 'JavaScript', 'SQL', 'Python'] },
  { group: 'Frameworks', items: ['React', 'Express', 'REST APIs', 'HTML', 'CSS'] },
  { group: 'Tools', items: ['Git', 'GitHub', 'VS Code'] },
  { group: 'Concepts', items: ['OOP', 'Data structures', 'Algorithms'] },
]

export const projects = [
  {
    id: 'carboniq',
    shape: 'leaf',
    name: 'CarbonIQ',
    kind: 'AI carbon accounting',
    when: 'Oct 2026',
    text: 'Reads business data out of documents and works out Scope 1, 2 and 3 carbon emissions using Indian emission factors and EXIOBASE-based modelling.',
    tech: ['React', 'Node.js', 'Express', 'MongoDB', 'Multimodal AI'],
    code: 'https://github.com/aakashraj7/CarbonIQ',
  },
  {
    id: 'nexvolt',
    shape: 'bolt',
    name: 'NexVolt',
    kind: 'E-commerce with payment recovery',
    when: 'Aug – Sep 2026',
    text: 'An electronics store with Razorpay payments. Its RevivePay engine works out why a payment failed, starts a recovery flow, sends a new payment link and checks the final status.',
    tech: ['React', 'TypeScript', 'Node.js', 'MongoDB', 'Razorpay', 'Gemini'],
    code: 'https://github.com/aakashraj7/NexVolt',
    live: 'https://nex-volt-web.vercel.app/',
  },
  {
    id: 'vocalize',
    shape: 'wave',
    name: 'Vocalize',
    kind: 'Voice-first inventory',
    when: 'May – Jun 2026',
    text: 'Speak a command and stock gets updated. Handles synonyms, several actions in one sentence, ledger images and audit logs, with a fallback when the AI is unsure.',
    tech: ['React', 'TypeScript', 'Node.js', 'MongoDB', 'Gemini'],
    code: 'https://github.com/aakashraj7/vocalize',
    live: 'https://vocalize-inventory.netlify.app/',
  },
  {
    id: 'quizzle',
    shape: 'question',
    name: 'Quizzle',
    kind: 'Quiz platform',
    when: 'Dec 2025 – Jan 2026',
    text: 'Timed quizzes by category, with scoring and public or private links you can share.',
    tech: ['HTML', 'CSS', 'JavaScript'],
    code: 'https://github.com/aakashraj7/quizzle',
    live: 'https://quizzle-celestius.netlify.app/',
  },
]

// when, what happened, the details, and the id of its memory if it has one
export const journey = [
  ['Sep 2025', 'Joined Chennai Institute of Technology', 'B.Tech Information Technology'],
  ['May – Jun 2026', 'Full stack developer at Nexarc', 'Nexarc Information Technology. Purchase Order, Pricing and User Management modules of a live OEM system (MERN).'],
  ['Oct 2026', 'Best UI/UX Design Award', 'Conscientia 2026, IIST Trivandrum'],
  ['Dec 2026', 'Finalist, CipherCop 2026', 'Hyderabad', 'cipher-cop'],
  ['Also', 'Finalist, International Innovation Challenge 3.0', 'Manipal University'],
  ['Also', 'Speaker and organiser', 'PromptVerse vibe coding workshop'],
]

export const certificates = [
  'Cisco Python Essentials 1 & 2',
  'HackerRank MySQL (Basic)',
  'HP AI for Beginners',
]

// the quick facts on the first screen
export const highlights = [
  ['450+', 'LeetCode solved'],
  ['10+', 'Projects built'],
  ['UI/UX', 'Design award'],
]
