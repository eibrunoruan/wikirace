// Wikipedia API helpers (server-side only)
const WIKI_API = {
  en: 'https://en.wikipedia.org/w/api.php',
  pt: 'https://pt.wikipedia.org/w/api.php',
};

/**
 * Parse a Wikipedia article and return HTML + links
 * @param {string} title - Article title
 * @param {'en'|'pt'} lang - Language
 * @returns {Promise<{ title: string, html: string, links: string[], displayTitle: string }>}
 */
async function parseArticle(title, lang = 'en') {
  const baseUrl = WIKI_API[lang] || WIKI_API.en;
  const params = new URLSearchParams({
    action: 'parse',
    page: title,
    prop: 'text|links|displaytitle',
    format: 'json',
    formatversion: '2',
    disableeditsection: 'true',
    disabletoc: 'false',
  });

  const res = await fetch(`${baseUrl}?${params}`, {
    headers: {
      'User-Agent': 'WikiRace/1.0 (Educational Game; https://github.com/wikirace)',
    },
  });

  if (!res.ok) {
    throw new Error(`Wikipedia API error: ${res.status}`);
  }

  const data = await res.json();

  if (data.error) {
    throw new Error(`Wikipedia error: ${data.error.info}`);
  }

  const parse = data.parse;
  let html = parse.text;

  // Sanitize HTML: remove edit links, navigation boxes, etc.
  html = sanitizeWikiHtml(html);

  // Extract valid article links (namespace 0 only)
  const links = (parse.links || [])
    .filter((l) => l.ns === 0 && l.exists !== false)
    .map((l) => l.title);

  return {
    title: parse.title,
    displayTitle: parse.displaytitle || parse.title,
    html,
    links,
  };
}

/**
 * Get random articles from Wikipedia
 * @param {'en'|'pt'} lang
 * @param {number} count
 * @returns {Promise<string[]>} Array of article titles
 */
async function getRandomArticles(lang = 'en', count = 2) {
  const baseUrl = WIKI_API[lang] || WIKI_API.en;
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    generator: 'random',
    grnnamespace: '0',
    grnlimit: String(Math.max(count * 3, 10)), // Get extras to filter
    prop: 'info',
  });

  const res = await fetch(`${baseUrl}?${params}`, {
    headers: {
      'User-Agent': 'WikiRace/1.0 (Educational Game; https://github.com/wikirace)',
    },
  });

  if (!res.ok) {
    throw new Error(`Wikipedia API error: ${res.status}`);
  }

  const data = await res.json();
  const pages = data.query?.pages || [];

  // Filter out very short articles and disambiguation pages
  const validPages = pages
    .filter((p) => !p.title.includes('(desambiguação)') && !p.title.includes('(disambiguation)'))
    .map((p) => p.title);

  return validPages.slice(0, count);
}

/**
 * Sanitize Wikipedia HTML for game display
 */
function sanitizeWikiHtml(html) {
  // Remove edit section links
  html = html.replace(/<span class="mw-editsection">[\s\S]*?<\/span>/gi, '');

  // Remove navigation boxes (navboxes)
  html = html.replace(/<div[^>]*class="[^"]*navbox[^"]*"[^>]*>[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/gi, '');
  html = html.replace(/<table[^>]*class="[^"]*navbox[^"]*"[^>]*>[\s\S]*?<\/table>/gi, '');

  // Remove "See also" external links section classes
  html = html.replace(/<div[^>]*class="[^"]*sister-?project[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '');

  // Remove authority control
  html = html.replace(/<div[^>]*class="[^"]*authority-control[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '');

  // Remove catlinks
  html = html.replace(/<div[^>]*class="[^"]*catlinks[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '');

  // Remove reflist/references sections (too noisy for gameplay)
  // Keep the actual reference markers [1], [2] etc. in text

  // Rewrite internal Wikipedia links to use data attributes for interception
  // Pattern: /wiki/Article_Title
  html = html.replace(
    /href="\/wiki\/([^"#]+)(?:#[^"]*)?"/g,
    (match, articlePath) => {
      const articleTitle = decodeURIComponent(articlePath.replace(/_/g, ' '));
      return `href="#" data-wiki-link="${encodeURIComponent(articleTitle)}" class="wiki-link"`;
    }
  );

  // Remove external links (keep text but remove href)
  html = html.replace(
    /href="https?:\/\/[^"]*"/g,
    'href="#" class="wiki-external-link" onclick="return false"'
  );

  return html;
}

/**
 * Check if a Wikipedia article exists
 * @param {string} title
 * @param {'en'|'pt'} lang
 * @returns {Promise<boolean>}
 */
async function articleExists(title, lang = 'en') {
  const baseUrl = WIKI_API[lang] || WIKI_API.en;
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    titles: title,
  });

  const res = await fetch(`${baseUrl}?${params}`, {
    headers: {
      'User-Agent': 'WikiRace/1.0 (Educational Game; https://github.com/wikirace)',
    },
  });

  const data = await res.json();
  const pages = data.query?.pages || [];
  return pages.length > 0 && !pages[0].missing;
}

module.exports = { parseArticle, getRandomArticles, articleExists, WIKI_API };
