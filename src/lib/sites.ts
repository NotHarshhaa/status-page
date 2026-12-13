export interface Site {
  id: string
  name: string
  url: string
  /** Public GitHub repository whose production deployments are shown. */
  repo: string
}

const OWNER = 'NotHarshhaa'

export const SITES: Site[] = [
  { id: 'portfolio', name: 'Portfolio', url: 'https://harshhaareddy.com', repo: `${OWNER}/personal-portfolio` },
  { id: 'cv', name: 'CV', url: 'https://cv.harshhaareddy.com', repo: `${OWNER}/cv-portfolio` },
  { id: 'blog', name: 'Blog', url: 'https://blog.harshhaareddy.com', repo: `${OWNER}/personal-blog` },
  { id: 'links', name: 'Links', url: 'https://links.harshhaareddy.com', repo: `${OWNER}/links-portfolio` },
  { id: 'mcp', name: 'MCP Playground', url: 'https://mcp.harshhaareddy.com', repo: `${OWNER}/mcp-playground` },
  { id: 'quill', name: 'Quill', url: 'https://quill.harshhaareddy.com', repo: `${OWNER}/quill` }
]

export const STATUS_URL = 'https://status.harshhaareddy.com'

/** The monitor publishes its results here. See .github/workflows/monitor.yml. */
export const HISTORY_URL = `https://raw.githubusercontent.com/${OWNER}/status-page/data/history.json`
