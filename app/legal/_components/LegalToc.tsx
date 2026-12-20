type LegalTocItem = {
  id: string;
  label: string;
};

export default function LegalToc({ items }: { items: LegalTocItem[] }) {
  if (!items.length) return null;

  return (
    <nav className="legal-toc not-prose" aria-label="İçindekiler">
      <p className="legal-toc-label">İçindekiler</p>
      <ol className="legal-toc-list">
        {items.map((item, index) => (
          <li key={item.id}>
            <a href={`#${item.id}`}>
              <span className="legal-toc-num">{String(index + 1).padStart(2, '0')}</span>
              <span>{item.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
