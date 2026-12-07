import { useEffect, useState } from 'react';
import { formatarDuracao, formatarMinutos } from '../dominio/horarios.js';
import { somarDuracao, somarPreco } from '../dominio/pacotes.js';
import { formatarValor, hojeLocal, rotuloDia } from '../dominio/financas.js';
import '../estilos/telas.css';
import './TelaDetalheAgendamento.css';

const SITUACAO = { agendado: 'Agendado', concluido: 'Concluído', cancelado: 'Cancelado', faltou: 'Faltou' };

// "quarta, 9/12"
function diaCurto(data) {
  const [a, m, d] = data.split('-').map(Number);
  const semana = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' }).format(new Date(a, m - 1, d)).split('-')[0];
  return `${semana}, ${d}/${m}`;
}

function linkWhatsapp(agendamento, cliente) {
  const telefone = String(cliente.telefone ?? '').replace(/\D/g, '');
  if (!telefone) return null;
  const servicos = agendamento.itens.map((i) => i.nome).join(', ');
  const texto = `Olá, ${cliente.nome.split(' ')[0]}! Confirmando seu horário ${diaCurto(agendamento.data)} às ${formatarMinutos(agendamento.inicio_min)}: ${servicos}. Até lá!`;
  return `https://wa.me/55${telefone}?text=${encodeURIComponent(texto)}`;
}

// aoMudarStatus pode lançar Error com .message.
export function TelaDetalheAgendamento({ agendamento, cliente, agora, aoVoltar, aoRemarcar, aoMudarStatus, aoAbrirCliente }) {
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  useEffect(() => {
    if (!confirmando) return undefined;
    const temporizador = setTimeout(() => setConfirmando(false), 4000);
    return () => clearTimeout(temporizador);
  }, [confirmando]);

  async function mudar(status) {
    setErro('');
    setEnviando(true);
    try {
      await aoMudarStatus(status);
    } catch (falha) {
      setErro(falha.message);
      setConfirmando(false);
      setEnviando(false);
    }
  }

  const cancelar = () => (confirmando ? mudar('cancelado') : setConfirmando(true));
  const fim = agendamento.inicio_min + agendamento.duracao_min;
  const whatsapp = cliente ? linkWhatsapp(agendamento, cliente) : null;

  return (
    <main className="tela detalhe">
      <div className="tela__barra">
        <button type="button" className="botao-texto" onClick={aoVoltar}>‹ Voltar</button>
      </div>

      <h1 className="tela__titulo">
        {cliente && !cliente.deleted_at
          ? <button type="button" className="botao-texto detalhe__cliente" onClick={aoAbrirCliente}>{cliente.nome}</button>
          : `${cliente?.nome ?? 'Cliente'} (cliente excluída)`}
      </h1>
      <p className="detalhe__quando numero">
        {rotuloDia(agendamento.data, hojeLocal(agora))} · {formatarMinutos(agendamento.inicio_min)} – {formatarMinutos(fim)} · {formatarDuracao(agendamento.duracao_min)}
      </p>
      <p className="detalhe__situacao">
        {SITUACAO[agendamento.status]}{agendamento.encaixe && ' · encaixe'}
      </p>

      <div className="cartao-lista">
        {agendamento.itens.map((item, i) => (
          <div key={`${item.servico_id}-${i}`} className="linha">
            <span className="linha__principal">
              {item.nome}
              <span className="linha__meta numero">{formatarDuracao(item.duracao_min)}</span>
            </span>
            <span className="linha__valor">{item.pacote_cliente_id ? 'pacote' : formatarValor(item.preco_centavos)}</span>
          </div>
        ))}
        <div className="linha detalhe__total numero">
          <span className="linha__principal">Total · {formatarDuracao(somarDuracao(agendamento.itens))}</span>
          <span>{formatarValor(somarPreco(agendamento.itens))}</span>
        </div>
      </div>

      {agendamento.observacoes && (
        <>
          <h2 className="rotulo-grupo">Observações</h2>
          <p className="detalhe__texto">{agendamento.observacoes}</p>
        </>
      )}
      {cliente?.observacoes && (
        <div className="detalhe__painel">
          <h2 className="rotulo-grupo">Sobre a cliente</h2>
          <p className="detalhe__texto">{cliente.observacoes}</p>
        </div>
      )}

      <div className="detalhe__acoes">
        {erro && <p role="alert" className="erro">{erro}</p>}
        {whatsapp && (
          <a className="botao-secundario detalhe__link" href={whatsapp} target="_blank" rel="noopener">Mandar mensagem no WhatsApp</a>
        )}
        {agendamento.status === 'agendado' ? (
          <>
            <button type="button" className="botao-primario" disabled={enviando} onClick={() => mudar('concluido')}>Concluir</button>
            <button type="button" className="botao-secundario" disabled={enviando} onClick={aoRemarcar}>Remarcar</button>
            <button type="button" className="botao-secundario" disabled={enviando} onClick={() => mudar('faltou')}>Faltou</button>
            <button type="button" className="botao-perigo" disabled={enviando} onClick={cancelar}>
              {confirmando ? 'Toque de novo para cancelar' : 'Cancelar horário'}
            </button>
          </>
        ) : (
          <button type="button" className="botao-secundario" disabled={enviando} onClick={() => mudar('agendado')}>Voltar para agendado</button>
        )}
      </div>
    </main>
  );
}
