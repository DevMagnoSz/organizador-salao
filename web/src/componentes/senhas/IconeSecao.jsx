import './IconeSecao.css';

const SIMBOLOS = {
  todas: (
    <>
      <circle cx="8" cy="15" r="3.5" />
      <path d="M10.5 12.5L19 4M16 7l3 3" />
    </>
  ),
  apagadas: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />,
};

export function IconeSecao({ secao }) {
  return (
    <span className="icone-secao" style={{ background: `var(--cor-secao-${secao})` }} aria-hidden="true">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--cor-secao-simbolo)"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {SIMBOLOS[secao]}
      </svg>
    </span>
  );
}
