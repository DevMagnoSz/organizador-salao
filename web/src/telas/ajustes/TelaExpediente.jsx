import { useState } from 'react';
import { diaDaSemana, formatarDuracao, formatarMinutos, paraMinutos } from '../../dominio/horarios.js';
import { hojeLocal } from '../../dominio/financas.js';
import '../../estilos/formulario.css';
import './TelaExpediente.css';

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const PASSOS = [5, 10, 15, 20, 30];
const INTERVALOS = [0, 5, 10, 15, 20, 30];
const MAX_FAIXAS = 4;
const FIM_DO_DIA = 23 * 60 + 55;

// Cada dia: { atende, faixas: [{ inicio, fim }] } com as horas em texto 'HH:MM' (campos de hora).
function diasDoExpediente(semana) {
  return semana.map((faixas) => ({
    atende: faixas.length > 0,
    faixas: faixas.map((f) => ({ inicio: formatarMinutos(f.inicio), fim: formatarMinutos(f.fim) })),
  }));
}

const faixasPadrao = () => [{ inicio: '09:00', fim: '12:00' }, { inicio: '13:00', fim: '18:00' }];

// Nova faixa: começa 1 h depois do fim da anterior (ou 09:00 se não há nenhuma), com 1 h, sem passar de 23:55.
// null = não cabe mais.
function proximaFaixa(faixas) {
  const fimAnterior = faixas.length > 0 ? paraMinutos(faixas[faixas.length - 1].fim) : 8 * 60;
  if (fimAnterior === null) return null;
  const inicio = fimAnterior + 60;
  if (inicio >= FIM_DO_DIA) return null;
  return { inicio: formatarMinutos(inicio), fim: formatarMinutos(Math.min(inicio + 60, FIM_DO_DIA)) };
}

// → { semana } com minutos, ou { erro } com a primeira mensagem de validação.
function montarSemana(dias) {
  const semana = [];
  for (let i = 0; i < 7; i++) {
    const dia = dias[i];
    if (!dia.atende) {
      semana.push([]);
      continue;
    }
    const faixas = [];
    for (const f of dia.faixas) {
      const inicio = paraMinutos(f.inicio);
      const fim = paraMinutos(f.fim);
      if (inicio === null || fim === null) return { erro: `${DIAS[i]}: informe o começo e o fim de cada período.` };
      if (fim <= inicio) return { erro: `${DIAS[i]}: o fim precisa ser depois do início.` };
      faixas.push({ inicio, fim });
    }
    faixas.sort((a, b) => a.inicio - b.inicio);
    for (let j = 1; j < faixas.length; j++) {
      if (faixas[j].inicio < faixas[j - 1].fim) return { erro: `${DIAS[i]}: os períodos se sobrepõem.` };
    }
    semana.push(faixas);
  }
  return { semana };
}

// Atendimentos marcados de hoje em diante que não cabem em nenhuma faixa do novo horário.
function foraDoNovoHorario(semana, agendamentos, hoje) {
  return agendamentos
    .filter((a) => a.status === 'agendado' && a.data >= hoje)
    .filter((a) => {
      const fim = a.inicio_min + a.duracao_min;
      return !semana[diaDaSemana(a.data)].some((f) => a.inicio_min >= f.inicio && fim <= f.fim);
    }).length;
}

// expediente: { semana, passo_min, intervalo_min } (hooks/useSalao.js). aoSalvar pode lançar Error com .message.
export function TelaExpediente({ expediente, agendamentos, agora, aoSalvar, aoVoltar }) {
  const [dias, setDias] = useState(() => diasDoExpediente(expediente.semana));
  const [passo, setPasso] = useState(expediente.passo_min);
  const [intervalo, setIntervalo] = useState(expediente.intervalo_min);
  const [erro, setErro] = useState('');
  const [salvo, setSalvo] = useState(null); // { foraDoHorario } depois de salvar
  const [enviando, setEnviando] = useState(false);

  const mudarDia = (i, mudar) => setDias((atuais) => atuais.map((d, j) => (j === i ? mudar(d) : d)));
  const marcarAtende = (i, atende) => mudarDia(i, (d) => ({ ...d, atende, faixas: atende && d.faixas.length === 0 ? faixasPadrao() : d.faixas }));
  const mudarHora = (i, k, campo, valor) => mudarDia(i, (d) => ({ ...d, faixas: d.faixas.map((f, j) => (j === k ? { ...f, [campo]: valor } : f)) }));
  const removerFaixa = (i, k) => mudarDia(i, (d) => ({ ...d, faixas: d.faixas.filter((_, j) => j !== k) }));
  const adicionarFaixa = (i, nova) => mudarDia(i, (d) => ({ ...d, faixas: [...d.faixas, nova] }));
  // Segunda (índice 1) para terça a sexta (2 a 5).
  const copiarSegunda = () => setDias((atuais) => atuais.map((d, j) => (
    j >= 2 && j <= 5 ? { atende: atuais[1].atende, faixas: atuais[1].faixas.map((f) => ({ ...f })) } : d
  )));

  async function salvar(evento) {
    evento.preventDefault();
    const montada = montarSemana(dias);
    if (montada.erro) return setErro(montada.erro);
    setErro('');
    setSalvo(null);
    setEnviando(true);
    try {
      await aoSalvar({ id: 'expediente', semana: montada.semana, passo_min: passo, intervalo_min: intervalo });
      setSalvo({ foraDoHorario: foraDoNovoHorario(montada.semana, agendamentos, hojeLocal(agora)) });
    } catch (falha) {
      setErro(falha.message);
    } finally {
      setEnviando(false);
    }
  }

  const fora = salvo?.foraDoHorario ?? 0;

  return (
    <form className="tela" onSubmit={salvar} noValidate>
      <header className="tela__barra">
        <button type="button" className="botao-texto" onClick={aoVoltar}>‹ Ajustes</button>
        <button type="submit" className="botao-texto" disabled={enviando}>Salvar</button>
      </header>
      <h1 className="tela__titulo">Horário de atendimento</h1>

      {erro && <p role="alert" className="erro">{erro}</p>}
      {salvo && <p className="ajuda">Horário salvo.</p>}
      {fora > 0 && (
        <p className="ajuda">
          {fora === 1 ? '1 atendimento marcado ficou fora do novo horário.' : `${fora} atendimentos marcados ficaram fora do novo horário.`} Eles continuam na agenda.
        </p>
      )}

      {DIAS.map((nome, i) => {
        const dia = dias[i];
        return (
          <section key={nome} className="expediente__dia">
            <h2 className="rotulo-grupo">{nome}</h2>
            <div className="cartao-lista">
              <label className="linha">
                <input type="checkbox" checked={dia.atende} onChange={(e) => marcarAtende(i, e.target.checked)} />
                <span className="linha__principal">Atende</span>
              </label>
              {dia.atende && dia.faixas.map((f, k) => (
                <div className="linha expediente__faixa" key={k}>
                  <span>das</span>
                  <input type="time" step="300" aria-label={`${nome}, começo do período ${k + 1}`} value={f.inicio}
                    onChange={(e) => mudarHora(i, k, 'inicio', e.target.value)} />
                  <span>às</span>
                  <input type="time" step="300" aria-label={`${nome}, fim do período ${k + 1}`} value={f.fim}
                    onChange={(e) => mudarHora(i, k, 'fim', e.target.value)} />
                  <button type="button" className="expediente__remover" aria-label="Remover período" onClick={() => removerFaixa(i, k)}>×</button>
                </div>
              ))}
            </div>
            {dia.atende && (
              <button type="button" className="botao-secundario"
                disabled={dia.faixas.length >= MAX_FAIXAS || !proximaFaixa(dia.faixas)}
                onClick={() => adicionarFaixa(i, proximaFaixa(dia.faixas))}>
                ＋ Adicionar período
              </button>
            )}
          </section>
        );
      })}

      <button type="button" className="botao-secundario expediente__copiar" onClick={copiarSegunda}>
        Copiar segunda para os dias úteis
      </button>

      <div className="formulario__campos">
        <div className="formulario__campo">
          <label htmlFor="campo-passo">Sugerir horários a cada</label>
          <select id="campo-passo" name="passo" value={passo} onChange={(e) => setPasso(Number(e.target.value))}>
            {PASSOS.map((min) => <option key={min} value={min}>{formatarDuracao(min)}</option>)}
          </select>
          <p className="ajuda">De quanto em quanto tempo a agenda sugere horários.</p>
        </div>

        <div className="formulario__campo">
          <label htmlFor="campo-intervalo">Intervalo entre atendimentos</label>
          <select id="campo-intervalo" name="intervalo" value={intervalo} onChange={(e) => setIntervalo(Number(e.target.value))}>
            {INTERVALOS.map((min) => <option key={min} value={min}>{formatarDuracao(min)}</option>)}
          </select>
          <p className="ajuda">Tempo para limpar e preparar a mesa depois de cada cliente. Não conta antes do almoço nem no fim do dia.</p>
        </div>
      </div>

      {erro && <p role="alert" className="erro">{erro}</p>}
      {salvo && <p className="ajuda">Horário salvo.</p>}
      <button type="submit" className="botao-primario" disabled={enviando}>Salvar horário</button>
    </form>
  );
}
