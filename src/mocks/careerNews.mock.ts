// UI mockup data for the Career Library dashboard news feed.
// Super admins add items from the dashboard; everyone else reads them.

export interface CareerNewsItem {
  id: string;
  heading: string;
  description: string;
  link: string;
  imageUrl: string;
  postedAt: string; // ISO date
}

const img = (id: string) => `https://images.unsplash.com/${id}?w=900&q=70&auto=format&fit=crop`;

export const CAREER_NEWS_MOCK: CareerNewsItem[] = [
  {
    id: 'news-001',
    heading: "India's semiconductor industry: New opportunities for young professionals",
    description:
      'Discover how semiconductor manufacturing and chip design are creating new career opportunities. With new fabrication plants announced across Gujarat, Assam and Karnataka, demand is rising for VLSI engineers, process technicians, materials scientists and supply-chain specialists. Students from electronics, physics, chemistry and even mechanical backgrounds can find a path into this fast-growing sector.',
    link: 'https://www.youtube.com/results?search_query=semiconductor+careers+india',
    imageUrl: img('photo-1518770660439-4636190af475'),
    postedAt: '2026-11-24',
  },
  {
    id: 'news-002',
    heading: 'AI is reshaping jobs — these are the skills employers want in 2027',
    description:
      'From prompt engineering to AI product management, new roles are appearing faster than ever. Recruiters say problem-solving, data literacy and the ability to work alongside AI tools now matter as much as technical depth. Here is what students can start learning today.',
    link: 'https://www.linkedin.com/feed/',
    imageUrl: img('photo-1677442136019-21780ecad995'),
    postedAt: '2026-11-20',
  },
  {
    id: 'news-003',
    heading: 'Green energy careers: solar and wind hiring set to double',
    description:
      "India's renewable-energy push is creating thousands of roles in solar installation, grid engineering, energy analytics and sustainability consulting. Many of these jobs welcome diploma holders as well as graduates.",
    link: 'https://mnre.gov.in/',
    imageUrl: img('photo-1497435334941-8c899ee9e8e9'),
    postedAt: '2026-11-15',
  },
  {
    id: 'news-004',
    heading: 'Healthcare beyond doctors: 10 allied health careers in demand',
    description:
      'Physiotherapy, medical lab technology, radiology, clinical research and health informatics are among the fastest-growing allied health fields. Learn about entry routes, entrance exams and typical salaries.',
    link: 'https://www.youtube.com/results?search_query=allied+health+careers',
    imageUrl: img('photo-1576091160550-2173dba999ef'),
    postedAt: '2026-11-08',
  },
  {
    id: 'news-005',
    heading: 'The space economy is opening up to private startups',
    description:
      'With private launch providers and satellite startups growing rapidly, aerospace engineering, data science and even space law are becoming exciting career options for Indian students.',
    link: 'https://www.isro.gov.in/',
    imageUrl: img('photo-1451187580459-43490279c0fa'),
    postedAt: '2026-10-30',
  },
  {
    id: 'news-006',
    heading: 'Data analytics: the most versatile skill across industries',
    description:
      'Retail, sports, finance and public policy are all hiring analysts. A short look at the tools, certifications and portfolio projects that help students stand out.',
    link: 'https://www.linkedin.com/learning/',
    imageUrl: img('photo-1460925895917-afdab827c52f'),
    postedAt: '2026-10-22',
  },
];
