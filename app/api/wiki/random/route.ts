import { NextRequest, NextResponse } from 'next/server';

const WIKI_API: Record<string, string> = {
  en: 'https://en.wikipedia.org/w/api.php',
  pt: 'https://pt.wikipedia.org/w/api.php',
};

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const lang = searchParams.get('lang') || 'pt';

  const baseUrl = WIKI_API[lang] || WIKI_API.en;

  try {
    const params = new URLSearchParams({
      action: 'query',
      format: 'json',
      formatversion: '2',
      generator: 'random',
      grnnamespace: '0',
      grnlimit: '10',
      prop: 'info|pageprops',
    });

    const res = await fetch(`${baseUrl}?${params}`, {
      headers: {
        'User-Agent': 'WikiRace/1.0 (Educational Game)',
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      return NextResponse.json({ error: `Wikipedia API error: ${res.status}` }, { status: 502 });
    }

    const data = await res.json();
    const pages = data.query?.pages || [];

    // Filter out disambiguation, very short, or non-content pages
    const validPages = pages.filter((p: { title: string; pageprops?: { disambiguation?: string } }) => {
      if (p.title.includes('(desambiguação)') || p.title.includes('(disambiguation)')) return false;
      if (p.pageprops?.disambiguation !== undefined) return false;
      return true;
    });

    if (validPages.length < 2) {
      return NextResponse.json({ error: 'Not enough valid articles found' }, { status: 500 });
    }

    return NextResponse.json({
      start: validPages[0].title,
      target: validPages[1].title,
    });
  } catch (err) {
    console.error('Random articles error:', err);
    return NextResponse.json({ error: 'Failed to fetch random articles' }, { status: 500 });
  }
}
