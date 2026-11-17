import { chaveDia, montarSemanas } from '../dominio/calendario.js';
import { corDaAtividade } from '../dominio/coresAtividade.js';
import { mesmoDia } from '../dominio/datas.js';
import './GradeMes.css';

const LETRAS_SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const MAX_ETIQUETAS = 3;
const formatoDia = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

function descreverDia(dia, atividades) {
  if (atividades.length === 0) return `${formatoDia.format(dia)}, nenhuma atividade`;
  const total = `${atividades.length} ${atividades.length === 1 ? 'atividade' : 'atividades'}`;
  return `${formatoDia.format(dia)}, ${total}: ${atividades.map((a) => a.titulo).join(', ')}`;
}

// Até 3 linhas: com mais de 3 atividades, a terceira vira "+N" (N = restantes + 1).
function Etiquetas({ atividades }) {
  const excedeu = atividades.length > MAX_ETIQUETAS;
  const visiveis = atividades.slice(0, excedeu ? MAX_ETIQUETAS - 1 : MAX_ETIQUETAS);
  return (
    <span className="grade-mes__etiquetas" aria-hidden="true">
      {visiveis.map((atividade) => (
        <span key={atividade.id} className="grade-mes__etiqueta" style={{ '--cor': `var(--cor-atividade-${corDaAtividade(atividade)})` }}>
          {atividade.titulo}
        </span>
      ))}
      {excedeu && <span className="grade-mes__mais">+{atividades.length - visiveis.length}</span>}
    </span>
  );
}

export function GradeMes({ ano, mes, agora, diaSelecionado, porDia, aoSelecionarDia }) {
  const inicioDeHoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());

  return (
    <div className="grade-mes">
      <div className="grade-mes__semana" aria-hidden="true">
        {LETRAS_SEMANA.map((letra, i) => <span key={i}>{letra}</span>)}
      </div>
      <div className="grade-mes__dias">
        {montarSemanas(ano, mes).flat().map((dia, i) => {
          if (!dia) return <span key={i} />;
          const atividades = porDia.get(chaveDia(dia)) ?? [];
          const classes = ['grade-mes__dia'];
          if (dia < inicioDeHoje) classes.push('grade-mes__dia--passado');
          if (mesmoDia(dia, agora)) classes.push('grade-mes__dia--hoje');
          return (
            <button
              key={i}
              type="button"
              className={classes.join(' ')}
              aria-label={descreverDia(dia, atividades)}
              aria-pressed={mesmoDia(dia, diaSelecionado)}
              onClick={() => aoSelecionarDia(dia)}
            >
              <span className="grade-mes__numero">{dia.getDate()}</span>
              <Etiquetas atividades={atividades} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
