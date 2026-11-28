import { useState } from 'react';
import { agruparPorDia, chaveDia, diasDaSemana, nomeDoMes } from '../dominio/calendario.js';
import { formatarDataExtensa, formatarHora, mesmoDia } from '../dominio/datas.js';
import { chaveOcorrencia, expandirOcorrencias } from '../dominio/recorrencia.js';
import { Segmentos } from '../componentes/financas/Segmentos.jsx';
import { GradeMes } from '../componentes/GradeMes.jsx';
import { GradeAno } from '../componentes/GradeAno.jsx';
import { GrupoAtividades } from '../componentes/GrupoAtividades.jsx';
import { ItemAtividade } from '../componentes/ItemAtividade.jsx';
import { Lupa } from '../componentes/Icones.jsx';
import './TelaMes.css';

const horario = ({ inicio, fim, dia_inteiro: diaInteiro }) => (diaInteiro ? 'Dia inteiro' : fim ? `${formatarHora(inicio)} – ${formatarHora(fim)}` : formatarHora(inicio));

// Dia inteiro primeiro, depois por início.
const porDiaInteiroEInicio = (a, b) => Boolean(b.dia_inteiro) - Boolean(a.dia_inteiro) || new Date(a.inicio) - new Date(b.inicio);

const OPCOES_VISAO = [
  { id: 'semana', nome: 'Semana' }, { id: 'mes', nome: 'Mês' }, { id: 'ano', nome: 'Ano' }, { id: 'lista', nome: 'Lista' },
];
const PASSO = { semana: 'Semana', mes: 'Mês', ano: 'Ano', lista: 'Mês' }; // rótulo das setas
const formatoDiaMes = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' });
const curto = (d) => formatoDiaMes.format(d).replace('.', '');
const DIAS_NA_LISTA = 14;

const Chevron = ({ caminho }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
    <path d={caminho} />
  </svg>
);

export function TelaMes({ atividades, agora, diaSelecionado, aoSelecionarDia, aoEditar, aoAbrirOpcoes, aoBuscar }) {
  const [mesVisivel, setMesVisivel] = useState({ ano: diaSelecionado.getFullYear(), mes: diaSelecionado.getMonth() });
  const [visao, setVisao] = useState('mes');
  const { ano, mes } = mesVisivel;
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const semana = diasDaSemana(diaSelecionado);
  const noPeriodoAtual = {
    semana: semana.some((d) => mesmoDia(d, agora)),
    ano: ano === agora.getFullYear(),
  }[visao] ?? (ano === agora.getFullYear() && mes === agora.getMonth());

  const irParaMes = (novoAno, novoMes) => {
    const alvo = new Date(novoAno, novoMes, 1); // normaliza a virada de ano
    setMesVisivel({ ano: alvo.getFullYear(), mes: alvo.getMonth() });
    const mesAtual = alvo.getFullYear() === agora.getFullYear() && alvo.getMonth() === agora.getMonth();
    aoSelecionarDia(mesAtual ? hoje : alvo);
  };

  // Semana: anda 7 dias a partir do dia selecionado; o mês visível acompanha.
  const irParaDia = (dia) => {
    setMesVisivel({ ano: dia.getFullYear(), mes: dia.getMonth() });
    aoSelecionarDia(dia);
  };
  const deslocar = (sentido) => {
    if (visao === 'semana') {
      irParaDia(new Date(diaSelecionado.getFullYear(), diaSelecionado.getMonth(), diaSelecionado.getDate() + 7 * sentido));
    } else if (visao === 'ano') irParaMes(ano + sentido, mes);
    else irParaMes(ano, mes + sentido);
  };
  const irParaHoje = () => (visao === 'semana' ? irParaDia(hoje) : irParaMes(agora.getFullYear(), agora.getMonth()));

  const noMes = expandirOcorrencias(atividades, new Date(ano, mes, 1), new Date(ano, mes + 1, 1));
  const doDia = noMes
    .filter((a) => a.inicio && mesmoDia(a.inicio, diaSelecionado))
    .sort(porDiaInteiroEInicio);
  const titulo = formatarDataExtensa(diaSelecionado);

  const inicioDoDia = new Date(diaSelecionado.getFullYear(), diaSelecionado.getMonth(), diaSelecionado.getDate());
  const proximosDias = visao === 'lista'
    ? [...agruparPorDia(expandirOcorrencias(
      atividades,
      inicioDoDia,
      new Date(inicioDoDia.getFullYear(), inicioDoDia.getMonth(), inicioDoDia.getDate() + DIAS_NA_LISTA),
    )).values()]
    : [];

  const daSemana = visao === 'semana'
    ? agruparPorDia(expandirOcorrencias(atividades, semana[0], new Date(semana[6].getFullYear(), semana[6].getMonth(), semana[6].getDate() + 1)))
    : null;
  const diasComAtividade = visao === 'ano'
    ? new Set(agruparPorDia(expandirOcorrencias(atividades, new Date(ano, 0, 1), new Date(ano + 1, 0, 1))).keys())
    : null;

  const tituloDia = (dia) => {
    const texto = formatarDataExtensa(dia);
    return mesmoDia(dia, agora) ? `Hoje · ${texto}` : texto;
  };
  const cabecalho = {
    semana: [nomeDoMes(semana[0].getFullYear(), semana[0].getMonth()), `${curto(semana[0])} – ${curto(semana[6])} · ${semana[6].getFullYear()}`],
    ano: [String(ano), null],
  }[visao] ?? [nomeDoMes(ano, mes), String(ano)];

  const item = (atividade) => (
    <ItemAtividade
      key={chaveOcorrencia(atividade)}
      atividade={atividade}
      meta={horario(atividade)}
      aoEditar={aoEditar}
      aoAbrirOpcoes={aoAbrirOpcoes}
    />
  );

  return (
    <main className="tela-mes">
      <header className="tela-mes__cabecalho">
        <h1 className="tela-mes__titulo">
          {cabecalho[0]}
          {cabecalho[1] && <span className="tela-mes__ano">{cabecalho[1]}</span>}
        </h1>
        {!noPeriodoAtual && (
          <button type="button" className="tela-mes__hoje" aria-label="Ir para hoje" onClick={irParaHoje}>
            Hoje
          </button>
        )}
        <button type="button" className="tela-mes__seta" aria-label={`${PASSO[visao]} anterior`} onClick={() => deslocar(-1)}>
          <Chevron caminho="m15 18-6-6 6-6" />
        </button>
        <button type="button" className="tela-mes__seta" aria-label={`${PASSO[visao] === 'Semana' ? 'Próxima' : 'Próximo'} ${PASSO[visao].toLowerCase()}`} onClick={() => deslocar(1)}>
          <Chevron caminho="m9 18 6-6-6-6" />
        </button>
        <button type="button" className="tela-mes__seta tela-mes__lupa" aria-label="Buscar" onClick={aoBuscar}>
          <Lupa />
        </button>
      </header>

      <Segmentos rotulo="Visão do calendário" opcoes={OPCOES_VISAO} valor={visao} aoMudar={setVisao} />

      {visao === 'semana' && (
        <div className="tela-mes__lista">
          {semana.map((dia) => {
            const lista = daSemana.get(chaveDia(dia)) ?? [];
            return (
              <div key={chaveDia(dia)}>
                <GrupoAtividades titulo={tituloDia(dia)}>{[...lista].sort(porDiaInteiroEInicio).map(item)}</GrupoAtividades>
                {lista.length === 0 && <p className="tela-mes__livre">Livre</p>}
              </div>
            );
          })}
        </div>
      )}

      {visao === 'ano' && (
        <GradeAno ano={ano} agora={agora} diasComAtividade={diasComAtividade}
          aoAbrirMes={(m) => { irParaMes(ano, m); setVisao('mes'); }} />
      )}

      {visao === 'mes' && (
        <>
          <GradeMes
            ano={ano}
            mes={mes}
            agora={agora}
            diaSelecionado={diaSelecionado}
            porDia={agruparPorDia(noMes)}
            aoSelecionarDia={aoSelecionarDia}
          />

          <div className="tela-mes__dia" aria-live="polite">
            <GrupoAtividades titulo={mesmoDia(diaSelecionado, agora) ? `Hoje · ${titulo}` : titulo}>
              {doDia.map(item)}
            </GrupoAtividades>
            {doDia.length === 0 && <p className="tela-mes__vazio">Nada neste dia. Toque em + para planejar.</p>}
          </div>
        </>
      )}

      {visao === 'lista' && (
        <div className="tela-mes__lista">
          {proximosDias.map((lista) => {
            const dia = new Date(lista[0].inicio);
            return (
              <GrupoAtividades key={chaveDia(dia)} titulo={tituloDia(dia)}>
                {[...lista].sort(porDiaInteiroEInicio).map(item)}
              </GrupoAtividades>
            );
          })}
          {proximosDias.length === 0 && <p className="tela-mes__vazio">Nada nos próximos 14 dias. Toque em + para planejar.</p>}
        </div>
      )}
    </main>
  );
}
