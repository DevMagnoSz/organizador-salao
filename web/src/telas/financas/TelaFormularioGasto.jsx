import { useEffect, useState } from 'react';
import { FORMAS_PAGAMENTO, formatarValor, hojeLocal, maisUsadas, nomeCategoria, paraCentavos, raizes, subcategoriasDe, textoDeCentavos } from '../../dominio/financas.js';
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

const OPCOES_PARCELAS = Array.from({ length: 23 }, (_, i) => i + 2);

// gasto = null cria um novo (já na categoria `categoriaInicial`); senão edita.
// `modelo` (Duplicar) preenche como novo, com a data de hoje.
// aoSalvar, aoSalvarParcelado e aoExcluir podem lançar Error com .message.
export function TelaFormularioGasto({
  gasto, modelo = null, categoriaInicial = null, fixoInicial = false, categorias, gastos = [], agora, aoSalvar, aoSalvarParcelado, aoDuplicar, aoExcluir, aoCancelar,
}) {
  const edicao = gasto !== null;
  const origem = gasto ?? modelo;
  const [valor, setValor] = useState(origem ? textoDeCentavos(origem.valor_centavos) : '');
  const [descricao, setDescricao] = useState(origem?.descricao ?? '');
  const [data, setData] = useState(gasto?.data ?? hojeLocal(agora));
  const [forma, setForma] = useState(origem?.forma_pagamento ?? 'credito');
  const [categoriaId, setCategoriaId] = useState(origem?.categoria_id ?? categoriaInicial ?? '');
  const [notas, setNotas] = useState(origem?.notas ?? '');
  const [fixo, setFixo] = useState(Boolean(gasto?.fixo_id) || fixoInicial);
  const [parcelas, setParcelas] = useState(1);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  useEffect(() => {
    if (!confirmando) return undefined;
    const temporizador = setTimeout(() => setConfirmando(false), 4000);
    return () => clearTimeout(temporizador);
  }, [confirmando]);

  const emParcela = Boolean(gasto?.parcelas);
  const podeParcelar = !edicao && forma === 'credito';
  const parcelado = podeParcelar && parcelas > 1;
  const totalCentavos = paraCentavos(valor);
  let textoParcelas = '';
  if (parcelado && totalCentavos) {
    const base = Math.floor(totalCentavos / parcelas);
    const sobra = totalCentavos - base * parcelas;
    textoParcelas = `${parcelas}× de ${formatarValor(base)}${sobra ? `, 1ª de ${formatarValor(base + sobra)}` : ''}`;
  }

  async function enviar(evento) {
    evento.preventDefault();
    const centavos = paraCentavos(valor);
    if (!centavos) return setErro('Informe um valor maior que zero.');
    if (!data) return setErro('Informe a data.');
    setErro('');
    setEnviando(true);
    try {
      const montado = {
        id: gasto?.id ?? crypto.randomUUID(),
        descricao: descricao.trim(),
        valor_centavos: centavos,
        data,
        forma_pagamento: forma,
        categoria_id: categoriaId || null,
        notas,
        fixo_id: parcelado ? null : fixo ? (gasto?.fixo_id ?? crypto.randomUUID()) : null,
      };
      if (parcelado) {
        await aoSalvarParcelado(montado, parcelas);
      } else {
        await aoSalvar({
          ...montado,
          parcelas_id: gasto?.parcelas_id ?? null,
          parcela: gasto?.parcela ?? null,
          parcelas: gasto?.parcelas ?? null,
        });
      }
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

  const usadas = edicao ? [] : maisUsadas(gastos, categorias);

  return (
    <form className="formulario-senha" onSubmit={enviar} noValidate>
      <header className="formulario-senha__barra">
        <button type="button" className="formulario-senha__botao-barra" onClick={aoCancelar}>Cancelar</button>
        <h1 className="formulario-senha__titulo">{edicao ? 'Editar gasto' : fixoInicial ? 'Novo gasto fixo' : 'Novo gasto'}</h1>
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
          {emParcela && <span className="formulario-gasto__ajuda">Parcela {gasto.parcela} de {gasto.parcelas}</span>}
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

        {podeParcelar && (
          <Campo id="campo-parcelas" rotulo="Parcelas">
            <select id="campo-parcelas" name="parcelas" value={parcelas} onChange={(e) => setParcelas(Number(e.target.value))}>
              <option value={1}>À vista</option>
              {OPCOES_PARCELAS.map((n) => <option key={n} value={n}>{n}×</option>)}
            </select>
            {textoParcelas && <span className="formulario-gasto__ajuda">{textoParcelas}</span>}
          </Campo>
        )}

        <Campo id="campo-categoria" rotulo="Categoria">
          <select id="campo-categoria" name="categoria_id" value={categoriaId} onChange={(e) => setCategoriaId(e.target.value)}>
            <option value="">Sem categoria</option>
            {usadas.length > 0 && (
              <optgroup label="Mais usadas">
                {usadas.map((c) => <option key={`uso-${c.id}`} value={c.id}>{nomeCategoria(c.id, categorias)}</option>)}
              </optgroup>
            )}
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

        <div className="formulario-gasto__fixo">
          <label className="formulario-gasto__fixo-rotulo">
            <input type="checkbox" checked={fixo && !parcelado} disabled={parcelado} onChange={(e) => setFixo(e.target.checked)} />
            Repetir todo mês
          </label>
          <span className="formulario-gasto__ajuda">No mês seguinte, aparece para lançar com um toque.</span>
        </div>

        {edicao && (
          <>
            <button type="button" className="formulario-gasto__duplicar" disabled={enviando} onClick={() => aoDuplicar(gasto)}>
              Duplicar gasto
            </button>
            <button type="button" className="formulario-gasto__excluir" disabled={enviando} onClick={excluir}>
              {confirmando ? (emParcela ? `Toque de novo para excluir as ${gasto.parcelas} parcelas` : 'Toque de novo para excluir') : 'Excluir gasto'}
            </button>
          </>
        )}
      </div>
    </form>
  );
}
