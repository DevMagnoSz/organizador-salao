import { CATEGORIAS, filtrarPorCategoria, filtrarPorGrupo, diasParaApagar } from '../../dominio/categoriasSenhas.js';
import { descreverProblemas } from '../../dominio/segurancaSenhas.js';
import { IconeCredencial } from '../../componentes/senhas/IconeCredencial.jsx';
import { CodigoVerificacao } from '../../componentes/senhas/CodigoVerificacao.jsx';
import './TelaListaSenhas.css';

const VAZIO = {
  todas: 'Nenhuma senha ainda. Toque em + para adicionar.',
  apagadas: 'Nada apagado. Itens apagados ficam aqui por 30 dias.',
};

const VAZIO_GRUPO = 'Nenhuma senha neste grupo. Toque em + para adicionar ou escolha o grupo ao editar uma senha.';

function textoSecundario(credencial, categoria, problemas, agora) {
  if (categoria === 'apagadas') return `Apaga em ${diasParaApagar(credencial, agora)} dias`;
  if (credencial.tipo === 'nota') return 'Nota';
  if (problemas.has(credencial.id)) return descreverProblemas(problemas.get(credencial.id));
  if (credencial.tipo === 'wifi') return 'Wi-Fi';
  return credencial.usuario || credencial.site;
}

// Também usada nos resultados da busca (TelaInicioSenhas).
export function LinhaCredencial({ credencial, categoria, problemas, agora, aoAbrir }) {
  const mostrarCodigo = categoria !== 'apagadas' && credencial.segredo_2fa;
  const alerta = categoria !== 'apagadas' && problemas.has(credencial.id);
  const secundario = textoSecundario(credencial, categoria, problemas, agora);
  return (
    <li>
      <button type="button" className="linha-credencial" onClick={() => aoAbrir(credencial.id)}>
        <IconeCredencial credencial={credencial} />
        <span className="linha-credencial__textos">
          <span className="linha-credencial__titulo">{credencial.titulo}</span>
          {secundario && (
            <span className={`linha-credencial__secundario${alerta ? ' linha-credencial__secundario--alerta' : ''}`}>
              {secundario}
            </span>
          )}
        </span>
        {mostrarCodigo && <CodigoVerificacao segredo={credencial.segredo_2fa} compacto />}
      </button>
    </li>
  );
}

// Lista de uma seção (`categoria`) ou, se `grupo` vier, das senhas daquele grupo (com botão Editar).
export function TelaListaSenhas({ categoria, grupo, credenciais, problemas, agora, aoAbrir, aoVoltar, aoEditarGrupo }) {
  const nome = grupo ? grupo.nome : CATEGORIAS.find((c) => c.id === categoria).nome;
  const itens = grupo ? filtrarPorGrupo(credenciais, grupo.id) : filtrarPorCategoria(credenciais, categoria, problemas);
  const categoriaLinhas = grupo ? 'todas' : categoria;

  return (
    <div className="lista-senhas">
      <header className="lista-senhas__barra">
        <button type="button" className="lista-senhas__voltar" onClick={aoVoltar} aria-label="Voltar para Senhas">
          <span aria-hidden="true">‹ </span>Senhas
        </button>
        {grupo && (
          <button type="button" className="lista-senhas__voltar" onClick={aoEditarGrupo}>Editar</button>
        )}
      </header>
      <div className="lista-senhas__corpo">
        <h1 className="lista-senhas__titulo">{nome}</h1>
        {categoria === 'apagadas' && (
          <p className="lista-senhas__ajuda">Itens apagados ficam aqui por 30 dias antes de sumirem de vez.</p>
        )}
        {itens.length === 0 ? (
          <p className="lista-senhas__vazio">{grupo ? VAZIO_GRUPO : VAZIO[categoria]}</p>
        ) : (
          <ul className="lista-senhas__cartao">
            {itens.map((c) => (
              <LinhaCredencial key={c.id} credencial={c} categoria={categoriaLinhas} problemas={problemas} agora={agora} aoAbrir={aoAbrir} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
