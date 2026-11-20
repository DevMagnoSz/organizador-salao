import { agruparAtividades } from '../dominio/agruparAtividades.js';
import { chaveOcorrencia, expandirOcorrencias } from '../dominio/recorrencia.js';
import { saudacaoPara } from '../dominio/saudacao.js';
import { formatarDataExtensa, formatarDiaCurto, formatarHora, mesmoDia } from '../dominio/datas.js';
import { GrupoAtividades } from '../componentes/GrupoAtividades.jsx';
import { ItemAtividade } from '../componentes/ItemAtividade.jsx';
import { CartaoProxima } from '../componentes/CartaoProxima.jsx';
import './TelaHoje.css';

const horario = ({ inicio, fim }) => (fim ? `${formatarHora(inicio)} – ${formatarHora(fim)}` : formatarHora(inicio));
const diaEHora = ({ inicio, dia_inteiro: diaInteiro }) =>
  `${formatarDiaCurto(inicio)} · ${diaInteiro ? 'Dia inteiro' : formatarHora(inicio)}`;
const diaInteiroMeta = () => 'Dia inteiro';

const Lupa = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

function descreverResumo(expandidas, agora) {
  const total = expandidas.filter((a) => a.inicio && mesmoDia(a.inicio, agora)).length;
  return `${total} ${total === 1 ? 'atividade' : 'atividades'}`;
}

export function TelaHoje({ atividades, agora, avisoBackup, aoEditar, aoAbrirOpcoes, aoAbrirAjustes, aoBuscar }) {
  const saudacao = saudacaoPara(agora);
  const inicioDeHoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const expandidas = expandirOcorrencias(atividades, inicioDeHoje, new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 8));
  const grupos = agruparAtividades(expandidas, agora);
  const vazio = !grupos.aSeguir && ![grupos.diaInteiro, grupos.maisCedo, grupos.maisTarde, grupos.proximosDias, grupos.semData]
    .some((lista) => lista.length);

  const itens = (lista, obterMeta, passada = false) =>
    lista.map((atividade) => (
      <ItemAtividade
        key={chaveOcorrencia(atividade)}
        atividade={atividade}
        meta={obterMeta?.(atividade)}
        passada={passada}
        aoEditar={aoEditar}
        aoAbrirOpcoes={aoAbrirOpcoes}
      />
    ));

  return (
    <main className="tela-hoje">
      <header className="tela-hoje__cabecalho">
        <p className="tela-hoje__saudacao">
          <span aria-hidden="true">{saudacao.emoji}</span> {saudacao.titulo}
        </p>
        <p className="tela-hoje__data">{formatarDataExtensa(agora)}</p>
        <button type="button" className="tela-hoje__lupa" aria-label="Buscar" onClick={aoBuscar}>
          <Lupa />
        </button>
        <h1 className="tela-hoje__titulo">Hoje</h1>
        <p className="tela-hoje__resumo">{descreverResumo(expandidas, agora)}</p>
      </header>

      <div className="tela-hoje__lista">
        {avisoBackup && (
          <button type="button" className="tela-hoje__aviso-backup" onClick={aoAbrirAjustes}>
            <span>Faça um backup — os dados só existem neste iPhone.</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        )}
        {vazio && (
          <p className="tela-hoje__vazio">Nada por aqui ainda. Toque em + para criar a primeira.</p>
        )}
        {grupos.diaInteiro.length > 0 && (
          <GrupoAtividades titulo="Dia inteiro">{itens(grupos.diaInteiro, diaInteiroMeta)}</GrupoAtividades>
        )}
        {grupos.maisCedo.length > 0 && (
          <GrupoAtividades titulo="Mais cedo">{itens(grupos.maisCedo, horario, true)}</GrupoAtividades>
        )}
        {grupos.aSeguir && (
          <GrupoAtividades titulo="A seguir">
            <li><CartaoProxima atividade={grupos.aSeguir} agora={agora} aoEditar={aoEditar} aoAbrirOpcoes={aoAbrirOpcoes} /></li>
          </GrupoAtividades>
        )}
        {grupos.maisTarde.length > 0 && (
          <GrupoAtividades titulo="Mais tarde">{itens(grupos.maisTarde, horario)}</GrupoAtividades>
        )}
        {grupos.proximosDias.length > 0 && (
          <GrupoAtividades titulo="Próximos dias">{itens(grupos.proximosDias, diaEHora)}</GrupoAtividades>
        )}
        {grupos.semData.length > 0 && (
          <GrupoAtividades titulo="Sem data">{itens(grupos.semData)}</GrupoAtividades>
        )}
      </div>

    </main>
  );
}
