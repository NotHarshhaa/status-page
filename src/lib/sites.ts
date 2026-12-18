export interface Site {
  id: string
  name: string
  /** What the site is, in a few words. */
  about: string
  url: string
  /** Public GitHub repository whose production deployments are shown. */
  repo: string
}

const OWNER = 'NotHarshhaa'

export const SITES: Site[] = [
  {
    id: 'portfolio',
    name: 'Portfolio',
    about: 'Projects, experience and how to get in touch',
    url: 'https://harshhaareddy.com',
    repo: `${OWNER}/personal-portfolio`
  },
  {
    id: 'cv',
    name: 'CV',
    about: 'Resume and work history',
    url: 'https://cv.harshhaareddy.com',
    repo: `${OWNER}/cv-portfolio`
  },
  {
    id: 'blog',
    name: 'Blog',
    about: 'Notes on AI engineering, cloud and DevOps',
    url: 'https://blog.harshhaareddy.com',
    repo: `${OWNER}/personal-blog`
  },
  {
    id: 'links',
    name: 'Links',
    about: 'Every profile and resource in one place',
    url: 'https://links.harshhaareddy.com',
    repo: `${OWNER}/links-portfolio`
  },
  {
    id: 'mcp',
    name: 'MCP Playground',
    about: 'A live MCP server to try in the browser',
    url: 'https://mcp.harshhaareddy.com',
    repo: `${OWNER}/mcp-playground`
  },
  {
    id: 'quill',
    name: 'Quill',
    about: 'Markdown notes that stay on your device',
    url: 'https://quill.harshhaareddy.com',
    repo: `${OWNER}/quill`
  },
  {
    id: 'agents',
    name: 'Agent Ops Lab',
    about: 'Simulated AI agents handle a production incident',
    url: 'https://agents.harshhaareddy.com',
    repo: `${OWNER}/agent-ops-lab`
  }
]

export const STATUS_URL = 'https://status.harshhaareddy.com'

/** The monitor publishes its results here. See .github/workflows/monitor.yml. */
export const HISTORY_URL = `https://raw.githubusercontent.com/${OWNER}/status-page/data/history.json`
