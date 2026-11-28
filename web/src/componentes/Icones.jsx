// Ícones usados em mais de uma tela.
const Svg = ({ tamanho, children }) => (
  <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const Lupa = () => <Svg tamanho={22}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>;

export const IconeLink = () => (
  <Svg tamanho={20}>
    <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" />
    <path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />
  </Svg>
);
