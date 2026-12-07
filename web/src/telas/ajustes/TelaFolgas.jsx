import { useState } from 'react';
import { hojeLocal, rotuloDia } from '../../dominio/financas.js';
import { formatarMinutos, paraMinutos, somarDias } from '../../dominio/horarios.js';
import '../../estilos/formulario.css';
import './TelaFolgas.css';

const MAX_DIAS_FOLGA = 60;

function Campo({ id, rotulo, children }) {
  return (
    <div className="formulario__campo">
      <label htmlFor={id}>{rotulo}</label>
      {children}
    </div>
  );
}

// Dias de De até Até, inclusive → { dias } ou { erro }. Até vazio = só o dia De.
function diasDaFolga(de, ate) {
  if (!de) return { erro: 'Informe o primeiro dia da folga.' };
  const fim = ate || de;
  if (fim < de) return { erro: 'A data final é antes da inicial.' };
  const dias = [];
  for (let dia = de; dia <= fim; dia = somarDias(dia, 1)) {
    if (dias.length === MAX_DIAS_FOLGA) return { erro: `Uma folga pode ter no máximo ${MAX_DIAS_FOLGA} dias.` };
    dias.push(dia);
  }
  return { dias };
}

const plural = (n, um, varios) => (n === 1 ? um : varios);

// folgas: [{ id: 'AAAA-MM-DD', motivo }]; bloqueios: [{ id, data, inicio_min, fim_min, motivo }].
// Todas as funções `aoX` devolvem Promise e podem lançar Error com .message.
export function TelaFolgas({ folgas, bloqueios, agendamentos, agora, aoSalvarFolgas, aoApagarFolga, aoSalvarBloqueio, aoApagarBloqueio, aoVoltar }) {
  const hoje = hojeLocal(agora);

  const [de, setDe] = useState(hoje);
  const [ate, setAte] = useState('');
  const [motivoFolga, setMotivoFolga] = useState('');
  const [confirmandoFolga, setConfirmandoFolga] = useState(false);
  const [erroFolga, setErroFolga] = useState('');
  const [enviandoFolga, setEnviandoFolga] = useState(false);

  const [data, setData] = useState(hoje);
  const [inicio, setInicio] = useState('');
  const [fim, setFim] = useState('');
  const [motivoBloqueio, setMotivoBloqueio] = useState('');
  const [erroBloqueio, setErroBloqueio] = useState('');
  const [enviandoBloqueio, setEnviandoBloqueio] = useState(false);

  const [erroLista, setErroLista] = useState('');

  const previa = diasDaFolga(de, ate);
  const contarAgendados = (dias) => agendamentos.filter((a) => a.status === 'agendado' && dias.includes(a.data)).length;
  const conflitosFolga = previa.dias ? contarAgendados(previa.dias) : 0;

  // Mudar as datas desfaz a confirmação pendente.
  const mudarPeriodo = (aoMudar) => (e) => { setConfirmandoFolga(false); aoMudar(e.target.value); };

  async function marcarFolga() {
    if (previa.erro) return setErroFolga(previa.erro);
    if (conflitosFolga > 0 && !confirmandoFolga) return setConfirmandoFolga(true);
    setErroFolga('');
    setEnviandoFolga(true);
    try {
      await aoSalvarFolgas(previa.dias, motivoFolga.trim());
      setAte('');
      setMotivoFolga('');
      setConfirmandoFolga(false);
    } catch (falha) {
      setErroFolga(falha.message);
    } finally {
      setEnviandoFolga(false);
    }
  }

  async function bloquear() {
    const inicioMin = paraMinutos(inicio);
    const fimMin = paraMinutos(fim);
    if (!data) return setErroBloqueio('Informe a data.');
    if (inicioMin === null || fimMin === null) return setErroBloqueio('Informe o horário de início e de fim.');
    if (fimMin <= inicioMin) return setErroBloqueio('O fim precisa ser depois do início.');
    setErroBloqueio('');
    setEnviandoBloqueio(true);
    try {
      await aoSalvarBloqueio({ id: crypto.randomUUID(), data, inicio_min: inicioMin, fim_min: fimMin, motivo: motivoBloqueio.trim() });
      setInicio('');
      setFim('');
      setMotivoBloqueio('');
    } catch (falha) {
      setErroBloqueio(falha.message);
    } finally {
      setEnviandoBloqueio(false);
    }
  }

  async function executar(acao) {
    setErroLista('');
    try {
      await acao();
    } catch (falha) {
      setErroLista(falha.message);
    }
  }

  const folgasFuturas = folgas.filter((f) => f.id >= hoje).sort((a, b) => a.id.localeCompare(b.id));
  const bloqueiosFuturos = bloqueios
    .filter((b) => b.data >= hoje)
    .sort((a, b) => a.data.localeCompare(b.data) || a.inicio_min - b.inicio_min);

  return (
    <main className="tela">
      <header className="tela__barra">
        <button type="button" className="botao-texto" onClick={aoVoltar}>‹ Ajustes</button>
      </header>
      <h1 className="tela__titulo">Folgas e bloqueios</h1>

      {erroLista && <p role="alert" className="erro">{erroLista}</p>}

      <section className="folgas__secao">
        <h2 className="rotulo-grupo">Folga</h2>
        <div className="formulario__campos">
          {erroFolga && <p role="alert" className="formulario__erro">{erroFolga}</p>}

          <Campo id="folga-de" rotulo="De">
            <input id="folga-de" type="date" value={de} onChange={mudarPeriodo(setDe)} />
          </Campo>

          <Campo id="folga-ate" rotulo="Até (opcional, para férias)">
            <input id="folga-ate" type="date" value={ate} onChange={mudarPeriodo(setAte)} />
          </Campo>

          <Campo id="folga-motivo" rotulo="Motivo (opcional)">
            <input id="folga-motivo" type="text" autoComplete="off" maxLength={80}
              value={motivoFolga} onChange={(e) => setMotivoFolga(e.target.value)} />
          </Campo>

          {confirmandoFolga && conflitosFolga > 0 && (
            <p className="ajuda">
              {conflitosFolga} {plural(conflitosFolga, 'atendimento está marcado', 'atendimentos estão marcados')} nesses dias.
              Eles continuam na agenda — remarque ou cancele.
            </p>
          )}

          <button type="button" className="botao-primario" disabled={enviandoFolga} onClick={marcarFolga}>
            {confirmandoFolga && conflitosFolga > 0 ? 'Marcar mesmo assim' : 'Marcar folga'}
          </button>
        </div>

        {folgasFuturas.length > 0 && (
          <div className="cartao-lista">
            {folgasFuturas.map((folga) => (
              <div className="linha" key={folga.id}>
                <span className="linha__principal">
                  {rotuloDia(folga.id, hoje)}
                  {folga.motivo && <span className="linha__meta">{folga.motivo}</span>}
                </span>
                <button type="button" className="botao-texto" onClick={() => executar(() => aoApagarFolga(folga.id))}>Reabrir</button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="folgas__secao">
        <h2 className="rotulo-grupo">Bloquear horário</h2>
        <div className="formulario__campos">
          {erroBloqueio && <p role="alert" className="formulario__erro">{erroBloqueio}</p>}

          <Campo id="bloqueio-data" rotulo="Data">
            <input id="bloqueio-data" type="date" value={data} onChange={(e) => setData(e.target.value)} />
          </Campo>

          <div className="folgas__horas">
            <Campo id="bloqueio-inicio" rotulo="das">
              <input id="bloqueio-inicio" type="time" step="300" value={inicio} onChange={(e) => setInicio(e.target.value)} />
            </Campo>
            <Campo id="bloqueio-fim" rotulo="às">
              <input id="bloqueio-fim" type="time" step="300" value={fim} onChange={(e) => setFim(e.target.value)} />
            </Campo>
          </div>

          <Campo id="bloqueio-motivo" rotulo="Motivo (opcional)">
            <input id="bloqueio-motivo" type="text" autoComplete="off" maxLength={80}
              value={motivoBloqueio} onChange={(e) => setMotivoBloqueio(e.target.value)} />
          </Campo>

          <button type="button" className="botao-primario" disabled={enviandoBloqueio} onClick={bloquear}>Bloquear</button>
        </div>

        {bloqueiosFuturos.length > 0 && (
          <div className="cartao-lista">
            {bloqueiosFuturos.map((bloqueio) => (
              <div className="linha" key={bloqueio.id}>
                <span className="linha__principal">
                  {rotuloDia(bloqueio.data, hoje)} · {formatarMinutos(bloqueio.inicio_min)}–{formatarMinutos(bloqueio.fim_min)}
                  {bloqueio.motivo && <span className="linha__meta">{bloqueio.motivo}</span>}
                </span>
                <button type="button" className="botao-texto" onClick={() => executar(() => aoApagarBloqueio(bloqueio.id))}>Remover</button>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
