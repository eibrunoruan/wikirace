import { NextRequest, NextResponse } from 'next/server';

const WIKI_API: Record<string, string> = {
  en: 'https://en.wikipedia.org/w/api.php',
  pt: 'https://pt.wikipedia.org/w/api.php',
};

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const title = searchParams.get('title');
  const lang = searchParams.get('lang') || 'pt';

  if (!title) {
    return NextResponse.json({ error: 'Missing title parameter' }, { status: 400 });
  }

  const baseUrl = WIKI_API[lang] || WIKI_API.en;

  try {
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
        'User-Agent': 'WikiRace/1.0 (Educational Game)',
      },
      next: { revalidate: 3600 }, // Cache for 1 hour
    });

    if (!res.ok) {
      return NextResponse.json({ error: `Wikipedia API error: ${res.status}` }, { status: 502 });
    }

    const data = await res.json();

    if (data.error) {
      return NextResponse.json({ error: data.error.info }, { status: 404 });
    }

    const parse = data.parse;
    let html = parse.text;

    // Sanitize
    html = sanitizeWikiHtml(html, lang);

    // Extract valid links
    const links = (parse.links || [])
      .filter((l: { ns: number; exists?: boolean }) => l.ns === 0 && l.exists !== false)
      .map((l: { title: string }) => l.title);

    return NextResponse.json({
      title: parse.title,
      displayTitle: parse.displaytitle || parse.title,
      html,
      links,
    });
  } catch (err) {
    console.error('Wiki proxy error:', err);
    return NextResponse.json({ error: 'Failed to fetch from Wikipedia' }, { status: 500 });
  }
}

function sanitizeWikiHtml(html: string, lang: string): string {
  // Remove edit section links
  html = html.replace(/<span class="mw-editsection">[\s\S]*?<\/span>/gi, '');

  // Remove navboxes
  html = html.replace(/<div[^>]*class="[^"]*navbox[^"]*"[^>]*>[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/gi, '');
  html = html.replace(/<table[^>]*class="[^"]*navbox[^"]*"[^>]*>[\s\S]*?<\/table>/gi, '');

  // Remove authority control
  html = html.replace(/<div[^>]*class="[^"]*authority-control[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '');

  // Remove catlinks
  html = html.replace(/<div[^>]*class="[^"]*catlinks[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '');

  // Rewrite internal links
  const wikiPrefix = lang === 'pt' ? 'pt.wikipedia.org' : 'en.wikipedia.org';
  
  // Handle relative /wiki/ links
  html = html.replace(
    /href="\/wiki\/([^"#]+)(?:#[^"]*)?"/g,
    (_match: string, articlePath: string) => {
      const articleTitle = decodeURIComponent(articlePath.replace(/_/g, ' '));
      return `href="#" data-wiki-link="${encodeURIComponent(articleTitle)}" class="wiki-link"`;
    }
  );

  // Handle absolute wikipedia links
  html = html.replace(
    new RegExp(`href="https?://${wikiPrefix}/wiki/([^"#]+)(?:#[^"]*)?"`, 'g'),
    (_match: string, articlePath: string) => {
      const articleTitle = decodeURIComponent(articlePath.replace(/_/g, ' '));
      return `href="#" data-wiki-link="${encodeURIComponent(articleTitle)}" class="wiki-link"`;
    }
  );

  // Disable external links
  html = html.replace(
    /href="https?:\/\/[^"]*"/g,
    'href="#" class="wiki-external-link" onclick="return false"'
  );

  return html;
}
