import { useEffect, useState } from 'react';
import { FORMAS_PAGAMENTO, hojeLocal, paraCentavos, raizes, subcategoriasDe, textoDeCentavos } from '../../dominio/financas.js';
import '../senhas/TelaFormularioSenha.css';
import { Segmentos } from '../../componentes/financas/Segmentos.jsx';
import './TelaFormularioGasto.css';

function Campo({ id, rotulo, children }) {
  return (
    <div className="formulario-senha__campo">
      <label htmlFor={id}>{rotulo}</label>
      {children}
    </div>
  );
}

// gasto = null cria um novo (já na categoria `categoriaInicial`); senão edita.
// aoSalvar e aoExcluir podem lançar Error com .message.
export function TelaFormularioGasto({ gasto, categoriaInicial = null, categorias, agora, aoSalvar, aoExcluir, aoCancelar }) {
  const edicao = gasto !== null;
  const [valor, setValor] = useState(edicao ? textoDeCentavos(gasto.valor_centavos) : '');
  const [descricao, setDescricao] = useState(gasto?.descricao ?? '');
  const [data, setData] = useState(gasto?.data ?? hojeLocal(agora));
  const [forma, setForma] = useState(gasto?.forma_pagamento ?? 'credito');
  const [categoriaId, setCategoriaId] = useState(gasto?.categoria_id ?? categoriaInicial ?? '');
  const [notas, setNotas] = useState(gasto?.notas ?? '');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  useEffect(() => {
    if (!confirmando) return undefined;
    const temporizador = setTimeout(() => setConfirmando(false), 4000);
    return () => clearTimeout(temporizador);
  }, [confirmando]);

  async function enviar(evento) {
    evento.preventDefault();
    const centavos = paraCentavos(valor);
    if (!centavos) return setErro('Informe um valor maior que zero.');
    if (!data) return setErro('Informe a data.');
    setErro('');
    setEnviando(true);
    try {
      await aoSalvar({
        id: gasto?.id ?? crypto.randomUUID(),
        descricao: descricao.trim(),
        valor_centavos: centavos,
        data,
        forma_pagamento: forma,
        categoria_id: categoriaId || null,
        notas,
      });
    } catch (falha) {
      setErro(falha.message);
      setEnviando(false);
    }
  }

  async function excluir() {
    if (!confirmando) return setConfirmando(true);
    setEnviando(true);
    setErro('');
    try {
      await aoExcluir(gasto.id);
    } catch (falha) {
      setErro(falha.message);
      setConfirmando(false);
      setEnviando(false);
    }
  }

  return (
    <form className="formulario-senha" onSubmit={enviar} noValidate>
      <header className="formulario-senha__barra">
        <button type="button" className="formulario-senha__botao-barra" onClick={aoCancelar}>Cancelar</button>
        <h1 className="formulario-senha__titulo">{edicao ? 'Editar gasto' : 'Novo gasto'}</h1>
        <button type="submit" className="formulario-senha__botao-barra formulario-senha__botao-barra--salvar" disabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar'}
        </button>
      </header>

      <div className="formulario-senha__campos">
        {erro && <p role="alert" className="formulario-senha__erro">{erro}</p>}

        <Campo id="campo-valor" rotulo="Valor">
          <div className="formulario-gasto__valor">
            <span aria-hidden="true">R$</span>
            <input id="campo-valor" name="valor" type="text" inputMode="decimal" autoComplete="off"
              autoFocus={!edicao} placeholder="0,00" value={valor} onChange={(e) => setValor(e.target.value)} />
          </div>
        </Campo>

        <Campo id="campo-descricao" rotulo="Descrição (opcional)">
          <input id="campo-descricao" name="descricao" type="text" autoComplete="off" maxLength={200}
            value={descricao} onChange={(e) => setDescricao(e.target.value)} />
        </Campo>

        <Campo id="campo-data" rotulo="Data">
          <input id="campo-data" name="data" type="date" value={data} onChange={(e) => setData(e.target.value)} />
        </Campo>

        <div className="formulario-senha__campo">
          <span id="rotulo-forma" className="formulario-gasto__rotulo">Forma de pagamento</span>
          <Segmentos rotulo="Forma de pagamento" opcoes={FORMAS_PAGAMENTO} valor={forma} aoMudar={setForma} />
        </div>

        <Campo id="campo-categoria" rotulo="Categoria">
          <select id="campo-categoria" name="categoria_id" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
            <option value="">Sem categoria</option>
            {raizes(categorias).map((raiz) => (
              <optgroup key={raiz.id} label={raiz.nome}>
                <option value={raiz.id}>{raiz.nome} (geral)</option>
                {subcategoriasDe(raiz.id, categorias).map((sub) => <option key={sub.id} value={sub.id}>{sub.nome}</option>)}
              </optgroup>
            ))}
          </select>
        </Campo>

        <Campo id="campo-notas" rotulo="Notas">
          <textarea id="campo-notas" name="notas" autoComplete="off" rows={4} maxLength={2000}
            value={notas} onChange={(e) => setNotas(e.target.value)} />
        </Campo>

        {edicao && (
          <button type="button" className="formulario-gasto__excluir" disabled={enviando} onClick={excluir}>
            {confirmando ? 'Toque de novo para excluir' : 'Excluir gasto'}
          </button>
        )}
      </div>
    </form>
  );
}
