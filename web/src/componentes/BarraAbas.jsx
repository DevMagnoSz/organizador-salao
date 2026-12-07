import './BarraAbas.css';

const ABAS = [
  { id: 'hoje', nome: 'Hoje', icone: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></> },
  { id: 'agenda', nome: 'Agenda', icone: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></> },
  { id: 'clientes', nome: 'Clientes', icone: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></> },
  { id: 'financas', nome: 'Finanças', icone: <><rect x="2.5" y="5" width="19" height="14" rx="3" /><path d="M2.5 10h19M6.5 15h4" /></> },
  { id: 'ajustes', nome: 'Ajustes', icone: <><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></> },
];

export function BarraAbas({ abaAtual, aoMudarAba }) {
  return (
    <nav className="barra-abas" aria-label="Navegação">
      {ABAS.map((aba) => (
        <button
          key={aba.id}
          type="button"
          className="barra-abas__aba"
          aria-current={aba.id === abaAtual ? 'page' : undefined}
          onClick={() => aoMudarAba(aba.id)}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            {aba.icone}
          </svg>
          {aba.nome}
        </button>
      ))}
    </nav>
  );
}
