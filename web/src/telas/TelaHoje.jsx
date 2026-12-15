import { CartaoHorariosLivres } from '../componentes/CartaoHorariosLivres.jsx';
import { ListaDoDia } from '../componentes/ListaDoDia.jsx';
import { ocupaHorario, ocupacaoDoDia, formatarDuracao } from '../dominio/horarios.js';
import { somarPreco } from '../dominio/pacotes.js';
import { formatarValor, hojeLocal } from '../dominio/financas.js';
import './TelaHoje.css';

const saudacao = (hora) => (hora >= 5 && hora < 12 ? 'Bom dia' : hora >= 12 && hora < 18 ? 'Boa tarde' : 'Boa noite');
const semana = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' });
const diaMes = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' });

export function TelaHoje({ dados, servicos, clientePorId, agora, aoNovoAgendamento, aoAbrirAgendamento, aoCadastrarServicos }) {
  const hoje = hojeLocal(agora);
  const agoraMin = agora.getHours() * 60 + agora.getMinutes();
  const doDia = (dados.agendamentos ?? []).filter((a) => a.data === hoje && ocupaHorario(a));
  const previsto = doDia.reduce((t, a) => t + somarPreco(a.itens), 0);
  const { livre } = ocupacaoDoDia(hoje, dados);
  const resumo = [
    doDia.length && `${doDia.length} ${doDia.length === 1 ? 'cliente' : 'clientes'}`,
    doDia.length && `${formatarValor(previsto)} previsto`,
    livre > 0 && `${formatarDuracao(livre)} livres`,
  ].filter(Boolean).join(' · ');

  return (
    <main className="tela tela-hoje">
      <header className="tela-hoje__topo">
        <p className="tela-hoje__data">{semana.format(agora).replace('-feira', '')} · {diaMes.format(agora)}</p>
        <h1 className="tela__titulo">{saudacao(agora.getHours())}</h1>
      </header>
      <CartaoHorariosLivres hoje={hoje} agoraMin={agoraMin} dados={dados} servicos={servicos}
        aoEscolher={aoNovoAgendamento} aoCadastrarServicos={aoCadastrarServicos} />
      {resumo && <p className="tela-hoje__resumo">{resumo}</p>}
      {!doDia.length && servicos.length > 0 && <p className="vazio">Nenhuma cliente hoje — toque em + para agendar.</p>}
      <ListaDoDia dia={hoje} dados={dados} servicos={servicos} clientePorId={clientePorId} agoraMin={agoraMin}
        aoAbrirAgendamento={aoAbrirAgendamento}
        aoAgendarNaVaga={(inicio_min) => aoNovoAgendamento({ data: hoje, inicio_min })} />
    </main>
  );
}
