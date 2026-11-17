import { useId } from 'react';
import './GrupoAtividades.css';

// Os filhos devem ser <li>.
export function GrupoAtividades({ titulo, children }) {
  const idRotulo = useId();
  return (
    <section className="grupo-atividades" aria-labelledby={idRotulo}>
      <h2 id={idRotulo} className="grupo-atividades__rotulo">{titulo}</h2>
      <ul className="grupo-atividades__lista">{children}</ul>
    </section>
  );
}
