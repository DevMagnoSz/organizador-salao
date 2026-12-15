import { useState } from 'react';
import { proximosHorarios, formatarMinutos, formatarDuracao, diaDaSemana } from '../dominio/horarios.js';
import './CartaoHorariosLivres.css';

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export function CartaoHorariosLivres({ hoje, agoraMin, dados, servicos, aoEscolher, aoCadastrarServicos }) {
  const [escolhido, setEscolhido] = useState(null);
  const ativos = servicos.filter((s) => s.ativo !== false);
  if (!ativos.length) {
    return (
      <section className="horarios-livres">
        <p className="horarios-livres__aviso">Para começar, cadastre os serviços que você faz (nome, tempo e preço). Depois os horários livres aparecem aqui.</p>
        <button type="button" className="horarios-livres__chip horarios-livres__chip--primeiro" onClick={aoCadastrarServicos}>Cadastrar serviço</button>
      </section>
    );
  }

  // Padrão: o serviço mais agendado (empate: o primeiro da lista).
  const uso = new Map();
  for (const a of dados.agendamentos ?? []) {
    if (a.deleted_at || a.status === 'cancelado') continue;
    for (const i of a.itens) uso.set(i.servico_id, (uso.get(i.servico_id) ?? 0) + 1);
  }
  const maisAgendado = ativos.reduce((melhor, s) => ((uso.get(s.id) ?? 0) > (uso.get(melhor.id) ?? 0) ? s : melhor), ativos[0]);
  const servico = ativos.find((s) => s.id === escolhido) ?? maisAgendado;
  const horarios = proximosHorarios(hoje, agoraMin, servico.duracao_min, dados, { quantidade: 3 });

  return (
    <section className="horarios-livres">
      <div className="horarios-livres__topo">
        <label htmlFor="horarios-livres-servico">Próximos horários livres para</label>
        <select id="horarios-livres-servico" value={servico.id} onChange={(e) => setEscolhido(e.target.value)}>
          {ativos.map((s) => <option key={s.id} value={s.id}>{s.nome} · {formatarDuracao(s.duracao_min)}</option>)}
        </select>
      </div>
      {horarios.length ? (
        <div className="horarios-livres__chips">
          {horarios.map((h, i) => (
            <button key={`${h.data}-${h.inicio}`} type="button"
              className={`horarios-livres__chip${i === 0 ? ' horarios-livres__chip--primeiro' : ''}`}
              onClick={() => aoEscolher({ data: h.data, inicio_min: h.inicio, servico_id: servico.id })}>
              {h.data === hoje ? formatarMinutos(h.inicio) : `${DIAS[diaDaSemana(h.data)]} ${formatarMinutos(h.inicio)}`}
            </button>
          ))}
        </div>
      ) : (
        <p className="horarios-livres__aviso">Nenhum horário livre nos próximos 14 dias.</p>
      )}
    </section>
  );
}
