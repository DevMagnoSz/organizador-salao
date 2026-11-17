import { useEffect, useState } from 'react';

// Hora atual, atualizada a cada minuto (para "em 20 min", "agora", atrasadas).
export function useAgora() {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const intervalo = setInterval(() => setAgora(new Date()), 60_000);
    return () => clearInterval(intervalo);
  }, []);
  return agora;
}
