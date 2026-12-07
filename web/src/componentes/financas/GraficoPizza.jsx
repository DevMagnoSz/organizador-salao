import { useState } from 'react';
import { formatarValor } from '../../dominio/financas.js';
import './GraficoPizza.css';

const RAIO = 70; // meio da espessura de 28 (raio externo 84)
const CIRCUNFERENCIA = 2 * Math.PI * RAIO;
const FOLGA = 2;

const cor = (item, indice) => (item.chave === 'outros' ? 'var(--serie-outros)' : `var(--serie-${indice + 1})`);
const ativarComTeclado = (acao) => (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); acao(); }
};

// Rosca em SVG. itens = [{ chave, nome, total }] já fatiados (máx. 6, com "Outros"); legenda embaixo.
export function GraficoPizza({ itens, total, rotulo }) {
  const [selecionada, setSelecionada] = useState(null);
  if (total <= 0) return null;

  const descricao = (item) => `${item.nome}: ${formatarValor(item.total)}, ${Math.round((item.total / total) * 100)}%`;
  const alternar = (chave) => setSelecionada((atual) => (atual === chave ? null : chave));
  const escolhida = itens.find((i) => i.chave === selecionada);
  const unica = itens.length === 1;
  let inicio = 0;

  return (
    <div className="grafico-pizza">
      <div className="grafico-pizza__rosca">
        <svg viewBox="0 0 200 200" aria-label={rotulo}>
          <g transform="rotate(-90 100 100)">
            {itens.map((item, i) => {
              const tamanho = (item.total / total) * CIRCUNFERENCIA;
              const comeco = inicio;
              inicio += tamanho;
              const visivel = unica ? CIRCUNFERENCIA : Math.max(tamanho - FOLGA, 0.5);
              return (
                <circle
                  key={item.chave}
                  className="grafico-pizza__fatia"
                  cx="100" cy="100" r={RAIO}
                  fill="none"
                  stroke={cor(item, i)}
                  strokeWidth="28"
                  strokeDasharray={`${visivel} ${CIRCUNFERENCIA - visivel}`}
                  strokeDashoffset={unica ? 0 : -(comeco + FOLGA / 2)}
                  opacity={escolhida && escolhida !== item ? 0.35 : 1}
                  role="button"
                  tabIndex={0}
                  aria-pressed={item.chave === selecionada}
                  aria-label={descricao(item)}
                  onClick={() => alternar(item.chave)}
                  onKeyDown={ativarComTeclado(() => alternar(item.chave))}
                />
              );
            })}
          </g>
        </svg>
        <p role="status" className="grafico-pizza__centro">
          {escolhida ? (
            <>
              <span className="grafico-pizza__centro-nome">{escolhida.nome}</span>
              <span className="grafico-pizza__centro-valor">{formatarValor(escolhida.total)}</span>
              <span className="grafico-pizza__centro-nome">{Math.round((escolhida.total / total) * 100)}%</span>
            </>
          ) : (
            <>
              <span className="grafico-pizza__centro-nome">{rotulo}</span>
              <span className="grafico-pizza__centro-valor">{formatarValor(total)}</span>
            </>
          )}
        </p>
      </div>

      <ul className="grafico-pizza__legenda">
        {itens.map((item, i) => (
          <li key={item.chave}>
            <button
              type="button"
              className="grafico-pizza__item"
              aria-pressed={item.chave === selecionada}
              aria-label={descricao(item)}
              style={{ opacity: escolhida && escolhida !== item ? 0.35 : 1 }}
              onClick={() => alternar(item.chave)}
            >
              <span className="grafico-pizza__cor" style={{ background: cor(item, i) }} aria-hidden="true" />
              <span className="grafico-pizza__nome">{item.nome}</span>
              <span className="grafico-pizza__valor" aria-hidden="true">
                {formatarValor(item.total)} · {Math.round((item.total / total) * 100)}%
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
