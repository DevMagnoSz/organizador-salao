import { ListaDoDia } from '../componentes/ListaDoDia.jsx';
import { Segmentos } from '../componentes/Segmentos.jsx';
import { diasDaSemana, chaveDia, semanasDoMes } from '../dominio/calendario.js';
import { ocupacaoDoDia, ocupaHorario, somarDias, formatarDuracao } from '../dominio/horarios.js';
import { deslocarMes, hojeLocal, nomeMes } from '../dominio/financas.js';
import './TelaAgenda.css';

const LETRAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const dataExtensa = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
const VISOES = [{ id: 'semana', nome: 'Semana' }, { id: 'mes', nome: 'Mês' }];
const diaMes = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' });
const paraData = (dia) => { const [a, m, d] = dia.split('-').map(Number); return new Date(a, m - 1, d); };

const Seta = ({ sentido }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={sentido === 'esquerda' ? 'm15 5-7 7 7 7' : 'm9 5 7 7-7 7'} />
  </svg>
);

// visao: 'semana' (faixa de 7 dias) ou 'mes' (calendário do mês, como no iPhone, com ponto nos dias com atendimento).
export function TelaAgenda({ dados, servicos, clientePorId, agora, diaSelecionado, visao = 'semana', aoMudarVisao, aoSelecionarDia, aoNovoAgendamento, aoAbrirAgendamento }) {
  const hoje = hojeLocal(agora);
  const eHoje = diaSelecionado === hoje;
  const agoraMin = agora.getHours() * 60 + agora.getMinutes();
  const semana = diasDaSemana(paraData(diaSelecionado)).map(chaveDia);
  const { trabalho, livre, percentual } = ocupacaoDoDia(diaSelecionado, dados);
  const mes = diaSelecionado.slice(0, 7);
  const atendimentosPorDia = new Map();
  if (visao === 'mes') {
    for (const a of dados.agendamentos ?? []) {
      if (a.data.startsWith(mes) && ocupaHorario(a)) atendimentosPorDia.set(a.data, (atendimentosPorDia.get(a.data) ?? 0) + 1);
    }
  }
  const mudarMes = (delta) => aoSelecionarDia(`${deslocarMes(mes, delta)}-01`);

  return (
    <main className="tela tela-agenda">
      <h1 className="tela__titulo">Agenda</h1>
      <div className="tela-agenda__visao">
        <Segmentos rotulo="Visão da agenda" opcoes={VISOES} valor={visao} aoMudar={aoMudarVisao} />
      </div>

      {visao === 'mes' ? (
        <section className="mes" aria-label={nomeMes(mes)}>
          <div className="mes__topo">
            <button type="button" className="semana__seta" aria-label="Mês anterior" onClick={() => mudarMes(-1)}><Seta sentido="esquerda" /></button>
            <h2 className="mes__nome">{nomeMes(mes)}</h2>
            <button type="button" className="semana__seta" aria-label="Próximo mês" onClick={() => mudarMes(1)}><Seta sentido="direita" /></button>
          </div>
          <div className="mes__grade" role="grid">
            <div className="mes__linha" role="row">
              {LETRAS.map((l, i) => <span key={i} className="semana__letra" role="columnheader">{l}</span>)}
            </div>
            {semanasDoMes(diaSelecionado).map((dias, s) => (
              <div className="mes__linha" role="row" key={s}>
                {dias.map((dia, i) => {
                  if (!dia) return <span key={i} role="gridcell" />;
                  const quantos = atendimentosPorDia.get(dia) ?? 0;
                  const classes = ['mes__dia', dia === hoje && 'mes__dia--hoje', !ocupacaoDoDia(dia, dados).trabalho && 'mes__dia--sem-expediente'];
                  return (
                    <button key={dia} type="button" role="gridcell" className={classes.filter(Boolean).join(' ')}
                      aria-pressed={dia === diaSelecionado}
                      aria-label={`${diaMes.format(paraData(dia))}${quantos ? `, ${quantos} ${quantos === 1 ? 'atendimento' : 'atendimentos'}` : ''}`}
                      onClick={() => aoSelecionarDia(dia)}>
                      <span className="mes__numero">{Number(dia.slice(8))}</span>
                      <span className={`mes__ponto${quantos ? ' mes__ponto--com' : ''}`} aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </section>
      ) : (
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
      )}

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
