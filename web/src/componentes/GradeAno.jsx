import { chaveDia, montarSemanas, nomeDoMes } from '../dominio/calendario.js';
import { mesmoDia } from '../dominio/datas.js';
import './GradeAno.css';

// 12 meses em miniatura; ponto nos dias com atividade. Cada mês é um botão que abre a visão Mês.
// diasComAtividade = Set de chaveDia.
export function GradeAno({ ano, agora, diasComAtividade, aoAbrirMes }) {
  return (
    <div className="grade-ano">
      {Array.from({ length: 12 }, (_, mes) => {
        const atual = ano === agora.getFullYear() && mes === agora.getMonth();
        const nome = nomeDoMes(ano, mes);
        return (
          <button key={mes} type="button" className="grade-ano__mes" aria-label={`Abrir ${nome} de ${ano}`} onClick={() => aoAbrirMes(mes)}>
            <span className={`grade-ano__nome${atual ? ' grade-ano__nome--atual' : ''}`}>{nome}</span>
            <span className="grade-ano__dias" aria-hidden="true">
              {montarSemanas(ano, mes).flat().map((dia, i) => {
                if (!dia) return <span key={i} />;
                const classes = ['grade-ano__dia'];
                if (mesmoDia(dia, agora)) classes.push('grade-ano__dia--hoje');
                if (diasComAtividade.has(chaveDia(dia))) classes.push('grade-ano__dia--com');
                return <span key={i} className={classes.join(' ')}>{dia.getDate()}</span>;
              })}
            </span>
          </button>
        );
      })}
    </div>
  );
}
