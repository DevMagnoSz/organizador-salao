import { linhaDoDia, servicoQueCabe, eFolga, formatarMinutos, formatarDuracao, ocupaHorario } from '../dominio/horarios.js';
import { somarPreco } from '../dominio/pacotes.js';
import { formatarValor } from '../dominio/financas.js';
import './ListaDoDia.css';

// "pacote + R$ 40,00": itens de pacote aparecem como "pacote"; o resto, somado.
function textoPreco(itens) {
  const partes = itens.filter((i) => i.pacote_cliente_id).map(() => 'pacote');
  const avulsos = itens.filter((i) => !i.pacote_cliente_id);
  if (avulsos.length || !partes.length) partes.push(formatarValor(somarPreco(avulsos)));
  return partes.join(' + ');
}

const nomesDosServicos = (a) => a.itens.map((i) => i.nome).join(' + ');

function CartaoAgendamento({ agendamento: a, cliente, agoraMin, proxima, aoAbrir }) {
  const concluido = a.status === 'concluido';
  const passou = agoraMin != null && a.status === 'agendado' && a.inicio_min + a.duracao_min <= agoraMin;
  const classes = ['lista-dia__cartao', proxima && 'lista-dia__cartao--proxima', concluido && 'lista-dia__cartao--concluido'];
  return (
    <button type="button" className={classes.filter(Boolean).join(' ')} onClick={() => aoAbrir(a)}>
      <span className="lista-dia__nome">
        {cliente?.nome ?? 'Cliente'}
        {proxima && <span className="lista-dia__destaque"> · próxima</span>}
      </span>
      <span className="lista-dia__detalhe">
        {nomesDosServicos(a)} · {formatarDuracao(a.duracao_min)} · {textoPreco(a.itens)}
      </span>
      {(a.encaixe || concluido || passou) && (
        <span className="lista-dia__marcas">
          {a.encaixe && <span>encaixe</span>}
          {concluido && <span>Concluído</span>}
          {passou && <span className="lista-dia__destaque">Concluir?</span>}
        </span>
      )}
    </button>
  );
}

export function ListaDoDia({ dia, dados, servicos, clientePorId, agoraMin, aoAbrirAgendamento, aoAgendarNaVaga }) {
  const itens = linhaDoDia(dia, dados, agoraMin);
  const folga = eFolga(dia, dados) ? dados.folgas.find((f) => f.id === dia) : null;
  const encerrados = (dados.agendamentos ?? [])
    .filter((a) => a.data === dia && !a.deleted_at && !ocupaHorario(a))
    .sort((a, b) => a.inicio_min - b.inicio_min);
  const idProxima = agoraMin == null ? null : itens.find((i) => i.tipo === 'agendamento'
    && i.agendamento.status === 'agendado' && i.inicio >= agoraMin)?.agendamento.id;

  const vazio = !folga && !itens.length && !encerrados.length;

  return (
    <div className="lista-dia">
      {folga && (
        <>
          <p className="lista-dia__folga">Folga{folga.motivo ? ` — ${folga.motivo}` : ''}</p>
          <p className="ajuda">Toque em + para encaixar alguém mesmo assim.</p>
        </>
      )}
      {vazio && <p className="vazio">Sem atendimento neste dia.</p>}

      {itens.map((item) => {
        const chave = `${item.tipo}-${item.inicio}-${item.agendamento?.id ?? item.bloqueio?.id ?? ''}`;
        if (item.tipo === 'agendamento') {
          const a = item.agendamento;
          return (
            <div className="lista-dia__item" key={chave}>
              <span className="lista-dia__hora">{formatarMinutos(item.inicio)}</span>
              <CartaoAgendamento agendamento={a} cliente={clientePorId.get(a.cliente_id)} agoraMin={agoraMin}
                proxima={a.id === idProxima} aoAbrir={aoAbrirAgendamento} />
            </div>
          );
        }
        if (item.tipo === 'bloqueio') {
          return (
            <div className="lista-dia__item" key={chave}>
              <span className="lista-dia__hora" />
              <p className="lista-dia__bloqueio">
                {formatarMinutos(item.inicio)} – {formatarMinutos(item.fim)} · {item.bloqueio.motivo || 'Bloqueado'}
              </p>
            </div>
          );
        }
        const cabe = servicoQueCabe(item.minutos, servicos);
        const texto = (
          <>
            <span className="numero">{formatarMinutos(item.inicio)} · livre {formatarDuracao(item.minutos)}</span>
            <span>{cabe ? `cabe ${cabe.nome}` : servicos.length ? 'curta demais' : ''}</span>
          </>
        );
        return (
          <div className="lista-dia__item" key={chave}>
            <span className="lista-dia__hora" />
            {cabe ? (
              <button type="button" className={`lista-dia__vaga${item.minutos >= 60 ? ' lista-dia__vaga--destaque' : ''}`}
                onClick={() => aoAgendarNaVaga(item.inicio)}>
                {texto}
              </button>
            ) : (
              <p className="lista-dia__vaga">{texto}</p>
            )}
          </div>
        );
      })}

      {encerrados.length > 0 && (
        <>
          <h2 className="rotulo-grupo">Cancelados e faltas</h2>
          {encerrados.map((a) => (
            <div className="lista-dia__item" key={a.id}>
              <span className="lista-dia__hora">{formatarMinutos(a.inicio_min)}</span>
              <button type="button" className="lista-dia__cartao lista-dia__cartao--encerrado" onClick={() => aoAbrirAgendamento(a)}>
                <span className="lista-dia__nome">{clientePorId.get(a.cliente_id)?.nome ?? 'Cliente'}</span>
                <span className="lista-dia__detalhe">{nomesDosServicos(a)} · {a.status === 'faltou' ? 'faltou' : 'cancelado'}</span>
              </button>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
