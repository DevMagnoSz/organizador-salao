import { Segmentos } from '../../componentes/financas/Segmentos.jsx';
import { VISOES_FINANCAS } from './TelaInicioFinancas.jsx';

// Painel da receita dos atendimentos concluídos (esboço: o executor completa).
export function TelaReceita({ agendamentos, vendas, clientePorId, agora, aoVerGastos }) {
  return (
    <div className="tela">
      <h1 className="tela__titulo">Finanças</h1>
      <Segmentos rotulo="Mostrar" opcoes={VISOES_FINANCAS} valor="receita" aoMudar={(v) => v === 'gastos' && aoVerGastos()} />
    </div>
  );
}
