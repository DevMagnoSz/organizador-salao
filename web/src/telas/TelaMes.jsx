import { useState } from 'react';
import { agruparPorDia, nomeDoMes } from '../dominio/calendario.js';
import { formatarDataExtensa, formatarHora, mesmoDia } from '../dominio/datas.js';
import { GradeMes } from '../componentes/GradeMes.jsx';
import { GrupoAtividades } from '../componentes/GrupoAtividades.jsx';
import { ItemAtividade } from '../componentes/ItemAtividade.jsx';
import './TelaMes.css';

const horario = ({ inicio, fim }) => (fim ? `${formatarHora(inicio)} – ${formatarHora(fim)}` : formatarHora(inicio));

const Chevron = ({ caminho }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
    <path d={caminho} />
  </svg>
);

export function TelaMes({ atividades, agora, diaSelecionado, aoSelecionarDia, aoEditar, aoAbrirOpcoes }) {
  const [mesVisivel, setMesVisivel] = useState({ ano: diaSelecionado.getFullYear(), mes: diaSelecionado.getMonth() });
  const { ano, mes } = mesVisivel;
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const noMesAtual = ano === agora.getFullYear() && mes === agora.getMonth();

  const irParaMes = (novoAno, novoMes) => {
    const alvo = new Date(novoAno, novoMes, 1); // normaliza a virada de ano
    setMesVisivel({ ano: alvo.getFullYear(), mes: alvo.getMonth() });
    const mesAtual = alvo.getFullYear() === agora.getFullYear() && alvo.getMonth() === agora.getMonth();
    aoSelecionarDia(mesAtual ? hoje : alvo);
  };

  const doDia = atividades
    .filter((a) => a.inicio && mesmoDia(a.inicio, diaSelecionado))
    .sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
  const titulo = formatarDataExtensa(diaSelecionado);

  return (
    <main className="tela-mes">
      <header className="tela-mes__cabecalho">
        <h1 className="tela-mes__titulo">
          {nomeDoMes(ano, mes)}
          <span className="tela-mes__ano">{ano}</span>
        </h1>
        {!noMesAtual && (
          <button type="button" className="tela-mes__hoje" aria-label="Ir para hoje" onClick={() => irParaMes(agora.getFullYear(), agora.getMonth())}>
            Hoje
          </button>
        )}
        <button type="button" className="tela-mes__seta" aria-label="Mês anterior" onClick={() => irParaMes(ano, mes - 1)}>
          <Chevron caminho="m15 18-6-6 6-6" />
        </button>
        <button type="button" className="tela-mes__seta" aria-label="Próximo mês" onClick={() => irParaMes(ano, mes + 1)}>
          <Chevron caminho="m9 18 6-6-6-6" />
        </button>
      </header>

      <GradeMes
        ano={ano}
        mes={mes}
        agora={agora}
        diaSelecionado={diaSelecionado}
        porDia={agruparPorDia(atividades)}
        aoSelecionarDia={aoSelecionarDia}
      />

      <div className="tela-mes__dia" aria-live="polite">
        <GrupoAtividades titulo={mesmoDia(diaSelecionado, agora) ? `Hoje · ${titulo}` : titulo}>
          {doDia.map((atividade) => (
            <ItemAtividade
              key={atividade.id}
              atividade={atividade}
              meta={horario(atividade)}
              aoEditar={aoEditar}
              aoAbrirOpcoes={aoAbrirOpcoes}
            />
          ))}
        </GrupoAtividades>
        {doDia.length === 0 && <p className="tela-mes__vazio">Nada neste dia. Toque em + para planejar.</p>}
      </div>
    </main>
  );
}
