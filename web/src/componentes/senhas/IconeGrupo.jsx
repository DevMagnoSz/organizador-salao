import './IconeSecao.css';

export const CAMINHO_PASTA = 'M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2.5h8.5A1.5 1.5 0 0 1 21 10v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18z';

// Círculo com pasta, no estilo do IconeSecao.
export function IconeGrupo() {
  return (
    <span className="icone-secao" style={{ background: 'var(--cor-secao-apagadas)' }} aria-hidden="true">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--cor-secao-simbolo)"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d={CAMINHO_PASTA} />
      </svg>
    </span>
  );
}
