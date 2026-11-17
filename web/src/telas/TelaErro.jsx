import './TelaErro.css';

export function TelaErro({ mensagem, aoTentarDeNovo }) {
  return (
    <main className="tela-erro">
      <h1>Não foi possível carregar a agenda</h1>
      <p>{mensagem}</p>
      <button type="button" onClick={aoTentarDeNovo}>Tentar de novo</button>
    </main>
  );
}
