import { SITE_CONFIG } from '@/config/site'
import { keySkillsData, skillsData } from '@/app/about/skills-data'

export interface SiteSearchPage {
  href: string
  title: string
  description: string
  keywords: string[]
  external?: boolean
}

export interface CareerRoleSummary {
  title: string
  company: string
  period: string
  location: string
  stack?: string
  highlights: string[]
}

/**
 * Allowlisted navigable pages and public profile links for site-wide search.
 */
export const SITE_SEARCH_PAGES: SiteSearchPage[] = [
  {
    href: '/',
    title: 'Home',
    description: `Overview of ${SITE_CONFIG.name} — Engineering Leadership & Full Stack Development.`,
    keywords: ['home', 'overview', 'portfolio', 'what i do', 'hands-on'],
  },
  {
    href: '/about',
    title: 'About Me',
    description:
      'Background, 20-year engineering leadership journey, technical skills, and how to get in touch.',
    keywords: [
      'about',
      'bio',
      'background',
      'career',
      'experience',
      'resume',
      'cv',
      'skills',
      'contact',
      'woolworths',
      'sydney',
    ],
  },
  {
    href: '/blog',
    title: 'Blog Posts',
    description: SITE_CONFIG.blog.description,
    keywords: [
      'blog',
      'articles',
      'writing',
      'tutorials',
      'nextjs',
      'contentful',
      'seo',
      'ai',
    ],
  },
  {
    href: '/rss.xml',
    title: 'RSS Feed',
    description: 'Subscribe to all published blog posts via RSS 2.0.',
    keywords: ['rss', 'feed', 'subscribe', 'xml'],
  },
  {
    href: SITE_CONFIG.social.github,
    title: 'GitHub Profile',
    description:
      'Open-source repositories, including the source code for this website.',
    keywords: ['github', 'code', 'open source', 'repos', 'repository'],
    external: true,
  },
  {
    href: SITE_CONFIG.social.linkedin,
    title: 'LinkedIn Profile',
    description: 'Connect professionally on LinkedIn.',
    keywords: ['linkedin', 'connect', 'network', 'profile', 'career'],
    external: true,
  },
]

export const SITE_SEARCH_STARTER_PROMPTS: string[] = [
  'What is Reggie’s engineering background?',
  'How does this blog run on free tiers?',
  'What is Reggie’s core tech stack?',
  'What did Reggie lead at Woolworths & WooliesX?',
  'How is AI search built with Google Gemini?',
  'How does on-demand ISR revalidation work?',
  'Where has Reggie worked across his 20-year career?',
  'How can I connect with Reggie or view his code?',
]

/**
 * Curated, privacy-safe professional career timeline (strictly excludes phone,
 * personal Gmail, birthday, home address, and any private PII).
 */
const CAREER_HISTORY: CareerRoleSummary[] = [
  {
    title: 'Engineering Chapter Lead',
    company: 'Woolworths Group',
    period: 'Nov 2023 – Present',
    location: 'Sydney, Australia',
    stack:
      'React, Angular, Adobe AEM, Next.js, Node.js, C#, ASP.NET Minimal API, Vertical Slice, GraphQL, SQL, MongoDB Atlas, Azure, Rancher, Dynatrace, Docker, Akamai, SEO, Microservices, Microfrontends, Lighthouse',
    highlights: [
      'Leads the product details web squad (engineers, product/business, and designers) for the Woolworths Supermarket website (product tiles, product details page, ratings & reviews).',
      'Architected and executed uplifts for the product details, ratings, and review pages to improve UX, SEO, and Lighthouse performance.',
      'Planned and delivered the React redesign of the supermarket product tile component with modern performance and accessibility standards.',
    ],
  },
  {
    title: 'Technical Lead',
    company: 'WooliesX',
    period: 'Nov 2022 – Dec 2023',
    location: 'Sydney, Australia',
    highlights: [
      'Led a multidisciplinary squad managing product tiles, product details, tagging, and promotion services for Woolworths Supermarket.',
      'Designed and delivered the Angular uplift for the core product tile component and improved reliability and performance of the pre-purchase promotions tagging service.',
    ],
  },
  {
    title: 'Senior Software Engineer',
    company: 'WooliesX',
    period: 'Sep 2021 – Nov 2022',
    location: 'Sydney, Australia',
    highlights: [
      'Implemented complex pricing mechanics and promotional experiences including Member Price, Specials, Buy More Save More, and Lower Shelf Price.',
      'Maintained the promotions tagging service and contributed to service modularisation.',
    ],
  },
  {
    title: 'Senior Software Engineer',
    company: 'Zip Co',
    period: 'Oct 2020 – Sep 2021',
    location: 'Sydney, Australia',
    stack:
      'React, Node.js, C#, ASP.NET API, GraphQL, SQL, MongoDB Atlas, Azure, New Relic, Kafka, Docker, Microservices, Microfrontends',
    highlights: [
      'Senior member of the customer acquisition engineering team for ZipAU, managing microservices for credit checks, identity validation, and fraud detection.',
      'Delivered new ZipAU branding across customer acquisition pages.',
    ],
  },
  {
    title: '.NET Developer',
    company: 'InfoTrack',
    period: 'Jan 2019 – Oct 2020',
    location: 'Sydney, Australia',
    stack:
      'React, Node.js, C#, ASP.NET API, REST, SQL, MSSQL, AWS, RabbitMQ, Rancher, Redis, DocuSign',
    highlights: [
      'Senior member of the PlanIT team building off-the-plan property management software and microservices for bulk property contract generation.',
      'Implemented a new design system for an emerging internal React component library.',
    ],
  },
  {
    title: 'Senior Engineer / Project Tech Lead',
    company: 'Adaca',
    period: 'May 2018 – Jan 2019',
    location: 'Sydney, Australia',
    stack: 'React, Node.js, C#, ASP.NET API, REST, SQL, GraphQL, MSSQL, Azure',
    highlights: [
      'Consultancy work leading an inventory management platform for Woolworths Group with predictive forecasting to reduce waste between retailers and vendors.',
    ],
  },
  {
    title: 'Head of Development',
    company: 'BizBox Inc',
    period: 'Feb 2014 – May 2018',
    location: 'Makati, Philippines',
    stack:
      'React, Node.js, C#, .NET, ASP.NET API, REST, SQL, GraphQL, MSSQL, Azure',
    highlights: [
      'Head of engineering managing multiple agile teams building healthcare platforms including Telemedicine, Hospital Information Systems, Electronic Health Records, and Queueing Systems.',
    ],
  },
  {
    title: 'Applications Consultant',
    company: 'NCS Group & EPS Computer Systems',
    period: 'Aug 2010 – Dec 2013',
    location: 'Singapore',
    stack: 'C#, .NET, ASP.NET API, REST, SQL, MSSQL, Azure',
    highlights: [
      'Consultancy supporting the Inland Revenue Authority of Singapore (IRAS), including migrating the entire website from .NET 1.0 to .NET 4.8.',
    ],
  },
  {
    title: 'Senior & Junior Software Developer',
    company: 'BizBox Inc & Software Laboratories Inc',
    period: 'Oct 2005 – Jul 2010',
    location: 'Makati, Philippines',
    stack: 'C#, .NET, ASP.NET API, REST, SQL, MSSQL',
    highlights: [
      'Started software engineering career in Makati building enterprise .NET web applications and SQL Server backends.',
    ],
  },
]

/**
 * Builds a compact (~700 tokens) plain-text profile context for Gemini site-wide search.
 */
export function buildProfileKnowledgeContext(): string {
  const skillsLines = Object.entries(skillsData).map(
    ([category, list]) => `- ${category}: ${list.join(', ')}`
  )

  const leadershipPillars = keySkillsData.map(
    (skill) => `- ${skill.title}: ${skill.description}`
  )

  const careerLines = CAREER_HISTORY.map((role) =>
    [
      `- ${role.title} at ${role.company} (${role.period}, ${role.location})`,
      role.stack ? `  Tech: ${role.stack}` : null,
      ...role.highlights.map((h) => `  • ${h}`),
    ]
      .filter(Boolean)
      .join('\n')
  )

  return [
    `Name: ${SITE_CONFIG.name}`,
    'Headline: Engineering Leader & Senior Full Stack Software Engineer (~20 years of experience since 2005)',
    'Location & Career Journey: Filipino software engineer whose career spans Makati (Philippines), Singapore, and Sydney (Australia), where he is currently based.',
    `Public Website: ${SITE_CONFIG.url}`,
    `Public Contact Email: ${SITE_CONFIG.contact.email}`,
    `GitHub: ${SITE_CONFIG.social.github}`,
    `LinkedIn: ${SITE_CONFIG.social.linkedin}`,
    '',
    'Professional Focus:',
    'Delivers performant, scalable, and user-centric enterprise web platforms with strong focus on React, Next.js, TypeScript, .NET/C#, Azure, micro frontends, microservices, SEO, WCAG accessibility, AI-driven development, and mentoring engineering teams.',
    '',
    'Technical Skills:',
    ...skillsLines,
    '',
    'Core Engineering & Leadership Pillars:',
    ...leadershipPillars,
    '',
    'Career History (2005 – Present):',
    ...careerLines,
  ].join('\n')
}
