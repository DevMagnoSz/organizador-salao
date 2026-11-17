import { CATEGORIAS, buscarCredenciais, contarPorCategoria, contarPorGrupo } from '../../dominio/categoriasSenhas.js';
import { IconeSecao } from '../../componentes/senhas/IconeSecao.jsx';
import { IconeGrupo } from '../../componentes/senhas/IconeGrupo.jsx';
import { LinhaCredencial } from './TelaListaSenhas.jsx';
import './TelaInicioSenhas.css';

const Chevron = () => (
  <svg className="inicio-senhas__chevron" width="8" height="14" viewBox="0 0 8 14" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M1 1l6 6-6 6" />
  </svg>
);

function CartaoSecao({ icone, nome, contagem, aoAbrir }) {
  return (
    <button type="button" className="inicio-senhas__secao" aria-label={`${nome}, ${contagem}`} onClick={aoAbrir}>
      {icone}
      <span className="inicio-senhas__contagem">{contagem}<Chevron /></span>
      <span className="inicio-senhas__nome">{nome}</span>
    </button>
  );
}

// Grade: Todas, Apagadas e um cartão por grupo criado.
export function TelaInicioSenhas({
  credenciais, grupos, problemas, carregado, erro, agora, busca,
  aoMudarBusca, aoAbrirCategoria, aoAbrirGrupo, aoAbrirCredencial, aoTentarDeNovo,
}) {
  if (!carregado && !erro) return null;

  const contagens = contarPorCategoria(credenciais, problemas);
  const contagensGrupos = contarPorGrupo(credenciais);
  const resultados = buscarCredenciais(credenciais, busca);
  const buscando = busca.trim() !== '';

  return (
    <div className="inicio-senhas">
      <div className="inicio-senhas__corpo">
        <h1 className="inicio-senhas__titulo">Senhas</h1>

        {erro ? (
          <div className="inicio-senhas__erro">
            <p role="alert">{erro}</p>
            <button type="button" onClick={aoTentarDeNovo}>Tentar de novo</button>
          </div>
        ) : (
          <>
            <div className="inicio-senhas__busca">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="6.5" />
                <path d="M16 16l4.5 4.5" />
              </svg>
              <input
                type="search"
                name="busca"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="Buscar"
                aria-label="Buscar senhas"
                value={busca}
                onChange={(e) => aoMudarBusca(e.target.value)}
              />
            </div>

            {!buscando && (
              <div className="inicio-senhas__grade">
                {CATEGORIAS.map(({ id, nome }) => (
                  <CartaoSecao key={id} icone={<IconeSecao secao={id} />} nome={nome} contagem={contagens[id]}
                    aoAbrir={() => aoAbrirCategoria(id)} />
                ))}
                {grupos.map((g) => (
                  <CartaoSecao key={g.id} icone={<IconeGrupo />} nome={g.nome} contagem={contagensGrupos.get(g.id) ?? 0}
                    aoAbrir={() => aoAbrirGrupo(g.id)} />
                ))}
              </div>
            )}

            {buscando && (resultados.length === 0 ? (
              <p className="inicio-senhas__vazio">Nada encontrado.</p>
            ) : (
              <ul className="lista-senhas__cartao">
                {resultados.map((c) => (
                  <LinhaCredencial key={c.id} credencial={c} categoria="todas" problemas={problemas}
                    agora={agora} aoAbrir={aoAbrirCredencial} />
                ))}
              </ul>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
