import { ListaDoDia } from '../componentes/ListaDoDia.jsx';
import { diasDaSemana, chaveDia } from '../dominio/calendario.js';
import { ocupacaoDoDia, somarDias, formatarDuracao } from '../dominio/horarios.js';
import { hojeLocal } from '../dominio/financas.js';
import './TelaAgenda.css';

const LETRAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const dataExtensa = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const paraData = (dia) => { const [a, m, d] = dia.split('-').map(Number); return new Date(a, m - 1, d); };

const Seta = ({ sentido }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={sentido === 'esquerda' ? 'm15 5-7 7 7 7' : 'm9 5 7 7-7 7'} />
  </svg>
);

export function TelaAgenda({ dados, servicos, clientePorId, agora, diaSelecionado, aoSelecionarDia, aoNovoAgendamento, aoAbrirAgendamento }) {
  const hoje = hojeLocal(agora);
  const eHoje = diaSelecionado === hoje;
  const agoraMin = agora.getHours() * 60 + agora.getMinutes();
  const semana = diasDaSemana(paraData(diaSelecionado)).map(chaveDia);
  const { trabalho, livre, percentual } = ocupacaoDoDia(diaSelecionado, dados);

  return (
    <main className="tela tela-agenda">
      <h1 className="tela__titulo">Agenda</h1>

      <div className="semana">
        <button type="button" className="semana__seta" aria-label="Semana anterior" onClick={() => aoSelecionarDia(somarDias(diaSelecionado, -7))}>
          <Seta sentido="esquerda" />
        </button>
        {semana.map((dia, i) => {
          const classes = ['semana__dia', dia === hoje && 'semana__dia--hoje', !ocupacaoDoDia(dia, dados).trabalho && 'semana__dia--sem-expediente'];
          return (
            <button key={dia} type="button" className={classes.filter(Boolean).join(' ')} aria-pressed={dia === diaSelecionado}
              onClick={() => aoSelecionarDia(dia)}>
              <span className="semana__letra">{LETRAS[i]}</span>
              <span className="semana__numero">{Number(dia.slice(8))}</span>
            </button>
          );
        })}
        <button type="button" className="semana__seta" aria-label="Próxima semana" onClick={() => aoSelecionarDia(somarDias(diaSelecionado, 7))}>
          <Seta sentido="direita" />
        </button>
      </div>

      <div className="tela-agenda__data">
        <p className="tela-agenda__extenso">{dataExtensa.format(paraData(diaSelecionado))}</p>
        {!eHoje && <button type="button" className="botao-texto" onClick={() => aoSelecionarDia(hoje)}>Hoje</button>}
        <input type="date" aria-label="Ir para a data" value={diaSelecionado}
          onChange={(e) => e.target.value && aoSelecionarDia(e.target.value)} />
      </div>

      {trabalho > 0 && (
        <div className="ocupacao">
          <p className="ocupacao__texto">Dia {percentual}% ocupado · {formatarDuracao(livre)} livres</p>
          <div className="ocupacao__barra"><div className="ocupacao__preenchimento" style={{ width: `${percentual}%` }} /></div>
        </div>
      )}

      <ListaDoDia dia={diaSelecionado} dados={dados} servicos={servicos} clientePorId={clientePorId}
        agoraMin={eHoje ? agoraMin : null} aoAbrirAgendamento={aoAbrirAgendamento}
        aoAgendarNaVaga={(inicio_min) => aoNovoAgendamento({ data: diaSelecionado, inicio_min })} />
    </main>
  );
}
