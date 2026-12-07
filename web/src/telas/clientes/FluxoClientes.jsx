import { useState } from 'react';
import { TelaListaClientes } from './TelaListaClientes.jsx';
import { TelaFormularioCliente } from './TelaFormularioCliente.jsx';
import { TelaDetalheCliente } from './TelaDetalheCliente.jsx';

// Guarda a navegação interna da aba Clientes e mostra uma tela por vez.
// clienteAberto (id) vem do App; o formulário fica aqui.
export function FluxoClientes({ clientes, servicos, pacotes, vendas, agendamentos, agora, clienteAberto, aoAbrirCliente, aoSalvarCliente, aoExcluirCliente, aoVenderPacote, aoCancelarVenda, aoAbrirAgendamento, aoNovoAgendamento }) {
  const [formulario, setFormulario] = useState(null); // null = fechado; { cliente } (null = nova)

  if (formulario) {
    return (
      <TelaFormularioCliente
        cliente={formulario.cliente}
        aoSalvar={async (dados) => {
          await aoSalvarCliente(dados);
          setFormulario(null);
        }}
        aoExcluir={async (id) => {
          await aoExcluirCliente(id);
          aoAbrirCliente(null);
          setFormulario(null);
        }}
        aoCancelar={() => setFormulario(null)}
      />
    );
  }

  const cliente = clienteAberto ? clientes.find((c) => c.id === clienteAberto) : null;
  if (cliente) {
    return (
      <TelaDetalheCliente
        cliente={cliente}
        servicos={servicos}
        pacotes={pacotes}
        vendas={vendas.filter((v) => v.cliente_id === cliente.id)}
        agendamentos={agendamentos}
        agora={agora}
        aoVoltar={() => aoAbrirCliente(null)}
        aoEditar={() => setFormulario({ cliente })}
        aoVenderPacote={aoVenderPacote}
        aoCancelarVenda={aoCancelarVenda}
        aoAbrirAgendamento={aoAbrirAgendamento}
        aoNovoAgendamento={() => aoNovoAgendamento(cliente.id)}
      />
    );
  }

  return (
    <TelaListaClientes
      clientes={clientes}
      aoAbrirCliente={aoAbrirCliente}
      aoNovaCliente={() => setFormulario({ cliente: null })}
    />
  );
}
