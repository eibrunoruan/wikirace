'use client';

interface PathHistoryProps {
  path: string[];
  startArticle: string;
}

export default function PathHistory({ path, startArticle }: PathHistoryProps) {
  return (
    <div className="sidebar-section">
      <h3>📂 Seu Caminho ({path.length})</h3>
      <ul className="path-list">
        {path.map((title, i) => (
          <li
            key={`${i}-${title}`}
            className={`path-item ${i === path.length - 1 ? 'current' : ''} ${i === 0 ? 'start' : ''}`}
          >
            <span className="step-num">{i + 1}</span>
            <span className="step-title" title={title}>
              {i > 0 && '→ '}{title}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
