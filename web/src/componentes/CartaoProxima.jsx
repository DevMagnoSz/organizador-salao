import { descreverTempoRelativo, formatarHora } from '../dominio/datas.js';
import { primeiroLink } from '../dominio/link.js';
import { IconeLink } from './Icones.jsx';
import './CartaoProxima.css';

export function CartaoProxima({ atividade, agora, aoEditar, aoAbrirOpcoes }) {
  const { titulo, descricao, inicio, fim } = atividade;
  const link = primeiroLink(descricao);
  const relativo = descreverTempoRelativo(inicio, fim, agora);
  const horario = [fim ? `${formatarHora(inicio)} – ${formatarHora(fim)}` : formatarHora(inicio), relativo]
    .filter(Boolean)
    .join(' · ');
  return (
    <div className="cartao-proxima">
      <button type="button" className="cartao-proxima__principal" onClick={() => aoEditar(atividade)}>
        <span className="cartao-proxima__horario">{horario}</span>
        <span className="cartao-proxima__titulo">{titulo}</span>
        {descricao && <span className="cartao-proxima__descricao">{descricao}</span>}
      </button>
      {link && (
        <a className="cartao-proxima__link" href={link} target="_blank" rel="noopener noreferrer">
          <IconeLink /> Abrir link
        </a>
      )}
      <button
        type="button"
        className="cartao-proxima__opcoes"
        aria-label={`Mais opções: ${titulo}`}
        onClick={() => aoAbrirOpcoes(atividade)}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
    </div>
  );
}
