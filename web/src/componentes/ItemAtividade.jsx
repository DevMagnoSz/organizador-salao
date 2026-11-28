import { primeiroLink } from '../dominio/link.js';
import { REPETICOES } from '../dominio/recorrencia.js';
import { IconeLink } from './Icones.jsx';
import './ItemAtividade.css';

export function ItemAtividade({ atividade, meta, passada, aoEditar, aoAbrirOpcoes }) {
  const { titulo, cor, repeticao } = atividade;
  const link = primeiroLink(atividade.descricao);
  return (
    <li className={`item-atividade${passada ? ' item-atividade--passada' : ''}`}>
      <span
        className="item-atividade__cor"
        style={{ background: `var(--cor-atividade-${cor ?? 'padrao'})` }}
        aria-hidden="true"
      />
      <button type="button" className="item-atividade__corpo" onClick={() => aoEditar(atividade)}>
        <span className="item-atividade__titulo">
          {titulo}
          {repeticao && (
            <>
              <svg className="item-atividade__repete" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12a9 9 0 0 1-15.5 6.2M3 12a9 9 0 0 1 15.5-6.2" />
                <path d="M18.5 2v4h-4M5.5 22v-4h4" />
              </svg>
              <span className="item-atividade__so-leitor">{`repete: ${REPETICOES[repeticao]}`}</span>
            </>
          )}
        </span>
        {meta && <span className="item-atividade__meta">{meta}</span>}
      </button>
      {link && (
        <a className="item-atividade__opcoes item-atividade__link" href={link} target="_blank" rel="noopener noreferrer" aria-label={`Abrir link: ${titulo}`}>
          <IconeLink />
        </a>
      )}
      <button
        type="button"
        className="item-atividade__opcoes"
        aria-label={`Mais opções: ${titulo}`}
        onClick={() => aoAbrirOpcoes(atividade)}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
    </li>
  );
}
