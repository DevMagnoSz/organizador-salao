import { useState } from 'react';
import { dominioDoSite } from '../../dominio/sites.js';
import './IconeCredencial.css';

// Ícone carregado direto do próprio site (nunca de serviço de terceiros): primeiro o da tela de início do iPhone,
// depois o favicon. O cache do navegador guarda a imagem; sem rede e sem cache, fica a inicial.
const CAMINHOS = ['/apple-touch-icon.png', '/favicon.ico'];

// Quadrado arredondado com o ícone do próprio site.
// Sem campo Site, usa o nome quando ele é um endereço ("gmail.com"). Sem site ou sem ícone: a inicial do título; nas redes Wi-Fi, o símbolo de Wi-Fi; nas notas, um documento.
export function IconeCredencial({ credencial, grande = false }) {
  const dominio = credencial.tipo === 'conta' ? dominioDoSite(credencial.site) ?? dominioDoSite(credencial.titulo) : null;
  const [falhas, setFalhas] = useState({ dominio: null, quantas: 0 }); // tentativas que não carregaram
  const classe = grande ? 'icone-credencial icone-credencial--grande' : 'icone-credencial';
  const tentativa = falhas.dominio === dominio ? falhas.quantas : 0;
  const comImagem = dominio && tentativa < CAMINHOS.length;

  return (
    <span className={comImagem ? `${classe} icone-credencial--site` : classe} aria-hidden="true">
      {comImagem ? (
        <img src={`https://${dominio}${CAMINHOS[tentativa]}`} alt="" loading="lazy" referrerPolicy="no-referrer"
          onError={() => setFalhas({ dominio, quantas: tentativa + 1 })} />
      ) : credencial.tipo === 'wifi' ? (
        <svg width="60%" height="60%" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round">
          <path d="M2.5 9.5a14 14 0 0 1 19 0M5.5 13a9.5 9.5 0 0 1 13 0M8.7 16.3a5 5 0 0 1 6.6 0" />
          <circle cx="12" cy="19.5" r="1" fill="currentColor" />
        </svg>
      ) : credencial.tipo === 'nota' ? (
        <svg width="60%" height="60%" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
          <path d="M14 3v5h5M9 13h6M9 17h6" />
        </svg>
      ) : (
        credencial.titulo.trim().charAt(0).toUpperCase()
      )}
    </span>
  );
}
