import type { PortfolioConfig } from './types';

/**
 * Everything personal on the site lives here. Edit, commit, push: the site rebuilds itself.
 * Empty links are hidden, so fill in only the ones you want shown.
 */
export const config: PortfolioConfig = {
  githubUsername: 'Wira42069',
  name: 'Wira',
  headline: 'Small tools that check the numbers for drivers, sellers and students.',
  intro:
    'I study at BINUS University and build things people can use the same afternoon: a commission audit for ride-hailing drivers, a payment-proof checker for online sellers, a career path for students. Every project below is public on GitHub.',
  status: 'Open to internships and project work',

  links: {
    email: '',
    linkedin: '',
    x: '',
    instagram: '',
    website: '',
    resume: '',
  },

  featured: [
    {
      repo: 'ojol-net-income',
      title: 'Net Ojol',
      summary:
        'Ride-hailing drivers type in trips or upload earnings screenshots and see every deduction itemised against the 8% commission cap. AI reads the screenshots; plain code does the maths.',
      stack: ['JavaScript', 'Vision AI', 'Charts', 'EN / ID'],
    },
    {
      repo: 'seller-proof-matcher',
      title: 'Mutasi Match',
      summary:
        'Online sellers drop in buyers’ transfer screenshots plus their own bank mutations and find out which payments actually arrived, before they ship.',
      stack: ['JavaScript', 'Vision AI', 'CSV export', 'EN / ID'],
    },
    {
      repo: 'beepath_gdg',
      title: 'BeePath',
      summary:
        'A career compass for BINUS students: pick a tech role, open a stage of its skill path and get matching certificates from a 3,500-entry campus archive.',
      stack: ['Next.js 16', 'Turso', 'Gemini', 'Playwright'],
    },
    {
      repo: 'NLP_aol',
      title: 'Tokopedia review emotions',
      summary:
        'Reads Indonesian marketplace reviews and tells a seller how customers feel and what about: shipping, quality, packaging, price or service. Runs on a laptop CPU.',
      stack: ['Python', 'scikit-learn', 'TF-IDF', 'Dashboard'],
    },
    {
      repo: 'Softeng',
      title: 'FlowDraft',
      summary:
        'A guided writing workspace: pick a topic, draft in a focused editor, restructure, cite and export to DOCX or PDF. Plan limits are enforced on the server.',
      stack: ['TypeScript', 'Vite', 'Node API', 'Groq'],
    },
    {
      repo: 'Data-Mining',
      title: 'Telecom churn prediction',
      summary:
        'Flags telecom customers likely to leave, following the full KDD process, explained with SHAP and served to a retention team as a Streamlit demo.',
      stack: ['Python', 'Jupyter', 'SHAP', 'Streamlit'],
      liveUrl: 'https://data-mining-5nwk32brrcqkszgktqe3ww.streamlit.app/',
    },
  ],

  hiddenRepos: [
    'Wira42069.github.io',
    'repository-test',
    'Test-Counter',
    'https---github.com-revou-fundamental-course-fundamental-Wira42069',
  ],
};
