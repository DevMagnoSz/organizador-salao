import { useEffect, useState } from 'react';
import { gerarCodigo, segundosRestantes } from '../../dominio/totp.js';
import './CodigoVerificacao.css';

const PERIODO = 30;
const RAIO = 8;
const CIRCUNFERENCIA = 2 * Math.PI * RAIO;

// Código TOTP com contagem regressiva. Com aoCopiar vira um botão; senão, só exibe.
export function CodigoVerificacao({ segredo, compacto = false, aoCopiar }) {
  const [codigo, setCodigo] = useState('');
  const [segundos, setSegundos] = useState(() => segundosRestantes());
  const [invalido, setInvalido] = useState(false);

  useEffect(() => {
    let ativo = true;
    function atualizar() {
      setSegundos(segundosRestantes());
      gerarCodigo(segredo).then(
        (novo) => { if (ativo) { setCodigo(novo); setInvalido(false); } },
        () => { if (ativo) setInvalido(true); },
      );
    }
    atualizar();
    const intervalo = setInterval(atualizar, 1000);
    return () => { ativo = false; clearInterval(intervalo); };
  }, [segredo]);

  const classe = `codigo-verificacao${compacto ? ' codigo-verificacao--compacto' : ''}`;
  if (invalido) return <span className={`${classe} codigo-verificacao--invalido`}>Chave inválida</span>;
  if (!codigo) return <span className={classe} />;

  const urgente = segundos <= 5;
  const conteudo = (
    <>
      <span className="codigo-verificacao__digitos">{codigo.slice(0, 3)} {codigo.slice(3)}</span>
      <svg className={`codigo-verificacao__anel${urgente ? ' codigo-verificacao__anel--urgente' : ''}`}
        width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
        <circle className="codigo-verificacao__trilho" cx="10" cy="10" r={RAIO} />
        <circle className="codigo-verificacao__progresso" cx="10" cy="10" r={RAIO}
          strokeDasharray={CIRCUNFERENCIA}
          strokeDashoffset={CIRCUNFERENCIA * (1 - segundos / PERIODO)}
          transform="rotate(-90 10 10)" />
      </svg>
    </>
  );
  const rotulo = `Código ${codigo}, muda em ${segundos} segundos`;

  if (aoCopiar) {
    return (
      <button type="button" className={classe} aria-label={rotulo} aria-live="off" onClick={() => aoCopiar(codigo)}>
        {conteudo}
      </button>
    );
  }
  return <span className={classe} role="img" aria-label={rotulo} aria-live="off">{conteudo}</span>;
}
