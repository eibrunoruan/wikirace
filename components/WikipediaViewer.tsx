'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import './WikipediaViewer.css';

interface WikipediaViewerProps {
  articleTitle: string;
  language: string;
  onNavigate: (title: string) => void;
}

export default function WikipediaViewer({ articleTitle, language, onNavigate }: WikipediaViewerProps) {
  const [html, setHtml] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [displayTitle, setDisplayTitle] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  // Fetch article content
  useEffect(() => {
    if (!articleTitle) return;

    let cancelled = false;
    setLoading(true);

    const fetchArticle = async () => {
      try {
        const res = await fetch(`/api/wiki?title=${encodeURIComponent(articleTitle)}&lang=${language}`);
        if (!res.ok) throw new Error('Failed to fetch');
        const data = await res.json();

        if (!cancelled) {
          setHtml(data.html);
          setDisplayTitle(data.displayTitle || data.title);
          setLoading(false);
        }
      } catch (err) {
        console.error('Failed to load article:', err);
        if (!cancelled) {
          setHtml('<p style="color: var(--accent-red);">Erro ao carregar artigo. Tente novamente.</p>');
          setLoading(false);
        }
      }
    };

    fetchArticle();
    return () => { cancelled = true; };
  }, [articleTitle, language]);

  // Scroll to top on article change
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
  }, [articleTitle]);

  // Intercept link clicks
  const handleClick = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    const link = target.closest('[data-wiki-link]') as HTMLElement;

    if (link) {
      e.preventDefault();
      e.stopPropagation();
      const wikiTitle = decodeURIComponent(link.getAttribute('data-wiki-link') || '');
      if (wikiTitle) {
        onNavigate(wikiTitle);
      }
    }
  }, [onNavigate]);

  if (loading) {
    return (
      <div className="wiki-viewer-loading">
        <div className="wiki-loading-skeleton">
          <div className="skel-title" />
          <div className="skel-line skel-w80" />
          <div className="skel-line skel-w100" />
          <div className="skel-line skel-w60" />
          <div className="skel-gap" />
          <div className="skel-line skel-w100" />
          <div className="skel-line skel-w90" />
          <div className="skel-line skel-w70" />
          <div className="skel-line skel-w85" />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="wiki-viewer"
      onClick={handleClick}
    >
      {displayTitle && (
        <div className="wiki-article-header">
          <div className="wiki-article-icon">W</div>
          <h1 className="wiki-article-title" dangerouslySetInnerHTML={{ __html: displayTitle }} />
        </div>
      )}
      <div
        className="wiki-article-body"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
