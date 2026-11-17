import { useState } from 'react';
import { lerSegredo } from '../../dominio/totp.js';
import { gerarSenhaForte } from '../../dominio/senhaForte.js';
import './TelaFormularioSenha.css';

function Campo({ id, rotulo, ajuda, children }) {
  return (
    <div className="formulario-senha__campo">
      <label htmlFor={id}>{rotulo}</label>
      {children}
      {ajuda && <p id={`${id}-ajuda`} className="formulario-senha__ajuda">{ajuda}</p>}
    </div>
  );
}

// credencial = null cria uma nova (do tipo `tipo`, no grupo `grupoInicial`); senão edita.
// grupos = [{ id, nome }] em ordem alfabética. aoSalvar pode lançar Error com .message.
export function TelaFormularioSenha({ credencial, tipo: tipoInicial = 'conta', grupos, grupoInicial = null, aoSalvar, aoCancelar }) {
  const edicao = credencial !== null;
  const [tipo, setTipo] = useState(credencial?.tipo ?? tipoInicial);
  const [titulo, setTitulo] = useState(credencial?.titulo ?? '');
  const [usuario, setUsuario] = useState(credencial?.usuario ?? '');
  const [senha, setSenha] = useState(credencial?.senha ?? '');
  const [site, setSite] = useState(credencial?.site ?? '');
  const [segredo, setSegredo] = useState(credencial?.segredo_2fa ?? '');
  const [notas, setNotas] = useState(credencial?.notas ?? '');
  const [grupoId, setGrupoId] = useState(credencial?.grupo_id ?? grupoInicial ?? '');
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const wifi = tipo === 'wifi';

  async function enviar(evento) {
    evento.preventDefault();
    if (!titulo.trim()) return setErro('Informe o nome.');
    let segredoNormalizado = '';
    if (!wifi && segredo.trim()) {
      try {
        segredoNormalizado = lerSegredo(segredo);
      } catch (falha) {
        return setErro(falha.message);
      }
    }
    setErro('');
    setEnviando(true);
    try {
      await aoSalvar({
        id: credencial?.id ?? crypto.randomUUID(),
        tipo,
        titulo: titulo.trim(),
        usuario: wifi ? '' : usuario,
        senha,
        site: wifi ? '' : site,
        notas,
        segredo_2fa: segredoNormalizado,
        grupo_id: grupoId || null,
        deleted_at: null,
      });
    } catch (falha) {
      setErro(falha.message);
      setEnviando(false);
    }
  }

  function sugerirSenha() {
    setSenha(gerarSenhaForte());
    setSenhaVisivel(true);
  }

  return (
    <form className="formulario-senha" onSubmit={enviar} noValidate>
      <header className="formulario-senha__barra">
        <button type="button" className="formulario-senha__botao-barra" onClick={aoCancelar}>Cancelar</button>
        <h1 className="formulario-senha__titulo">{edicao ? 'Editar senha' : 'Nova senha'}</h1>
        <button type="submit" className="formulario-senha__botao-barra formulario-senha__botao-barra--salvar" disabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar'}
        </button>
      </header>

      <div className="formulario-senha__campos">
        {erro && <p role="alert" className="formulario-senha__erro">{erro}</p>}

        {!edicao && (
          <div className="formulario-senha__segmentos" role="group" aria-label="Tipo">
            <button type="button" aria-pressed={!wifi} onClick={() => setTipo('conta')}>Conta</button>
            <button type="button" aria-pressed={wifi} onClick={() => setTipo('wifi')}>Wi-Fi</button>
          </div>
        )}

        <Campo id="campo-titulo" rotulo={wifi ? 'Nome da rede' : 'Site ou app'}>
          <input id="campo-titulo" name="titulo" type="text" autoComplete="off" maxLength={200}
            autoFocus={!edicao} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
        </Campo>

        {!wifi && (
          <Campo id="campo-usuario" rotulo="Usuário">
            <input id="campo-usuario" name="usuario" type="text" inputMode="email" autoComplete="off"
              autoCapitalize="none" spellCheck={false} value={usuario} onChange={(e) => setUsuario(e.target.value)} />
          </Campo>
        )}

        <Campo id="campo-senha" rotulo="Senha">
          <div className="formulario-senha__senha">
            <input id="campo-senha" name="senha" type={senhaVisivel ? 'text' : 'password'} autoComplete="new-password"
              autoCapitalize="none" spellCheck={false} value={senha} onChange={(e) => setSenha(e.target.value)} />
            <button type="button" className="formulario-senha__olho" aria-pressed={senhaVisivel}
              aria-label={senhaVisivel ? 'Ocultar senha' : 'Mostrar senha'} onClick={() => setSenhaVisivel(!senhaVisivel)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
                {senhaVisivel && <path d="M4 4l16 16" />}
              </svg>
            </button>
          </div>
          <button type="button" className="formulario-senha__sugerir" onClick={sugerirSenha}>Sugerir senha forte</button>
        </Campo>

        {!wifi && (
          <>
            <Campo id="campo-site" rotulo="Site">
              <input id="campo-site" name="site" type="url" inputMode="url" autoComplete="off"
                autoCapitalize="none" spellCheck={false} value={site} onChange={(e) => setSite(e.target.value)} />
            </Campo>
            <Campo id="campo-segredo" rotulo="Chave de verificação"
              ajuda="Cole a chave ou o link otpauth:// do autenticador.">
              <input id="campo-segredo" name="segredo_2fa" type="text" autoComplete="off"
                autoCapitalize="none" spellCheck={false} aria-describedby="campo-segredo-ajuda"
                value={segredo} onChange={(e) => setSegredo(e.target.value)} />
            </Campo>
          </>
        )}

        <Campo id="campo-grupo" rotulo="Grupo">
          <select id="campo-grupo" name="grupo_id" value={grupoId} onChange={(e) => setGrupoId(e.target.value)}>
            <option value="">Nenhum</option>
            {grupos.map((g) => <option key={g.id} value={g.id}>{g.nome}</option>)}
          </select>
        </Campo>

        <Campo id="campo-notas" rotulo="Notas">
          <textarea id="campo-notas" name="notas" autoComplete="off" rows={4} maxLength={2000}
            value={notas} onChange={(e) => setNotas(e.target.value)} />
        </Campo>
      </div>
    </form>
  );
}
