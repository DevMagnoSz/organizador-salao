"""Grava o vídeo de apresentação (20 s, 780×1688, MP4 H.264) em video/apresentacao.mp4.

Uso: npm run video  (precisa de Node 22, do Python do projeto com Playwright e do ffmpeg com libopenh264).
Gera a massa de testes, sobe o Vite, carrega a massa no IndexedDB, percorre o app com legendas e corta o MP4.
"""
import json, socket, subprocess, sys, tempfile, time
from pathlib import Path
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / 'video' / 'apresentacao.mp4'
PORTA = 5174
DURACAO = 20.0

SEMEAR = """async (dados) => {
  await new Promise((ok, falha) => {
    const p = indexedDB.open('organizador', 2);
    p.onsuccess = () => {
      const db = p.result; const nomes = Object.keys(dados).filter((t) => db.objectStoreNames.contains(t));
      const tx = db.transaction(nomes, 'readwrite');
      for (const t of nomes) { tx.objectStore(t).clear(); for (const r of dados[t]) tx.objectStore(t).put(r); }
      tx.oncomplete = () => { db.close(); ok(); }; tx.onerror = () => falha(tx.error);
    };
    p.onerror = () => falha(p.error);
  });
}"""

# Legendas, cartaz de abertura/encerramento e marca de toque, injetados na página só para a gravação.
# O zoom 2 faz a página de 780×1688 ter o layout de um iPhone (390×844) e ocupar o quadro inteiro.
EXTRAS = r"""
addEventListener('DOMContentLoaded', () => {
  document.documentElement.style.zoom = '2';
  const s = document.createElement('style'); s.textContent = `
  .v-legenda{position:fixed;left:16px;right:16px;bottom:100px;z-index:9999;background:#9a3c4c;color:#fff;border-radius:18px;
    padding:14px 18px;font:600 18px/1.3 -apple-system,system-ui,sans-serif;box-shadow:0 10px 30px rgb(0 0 0/.25);
    opacity:0;transform:translateY(12px);transition:opacity .3s,transform .3s;text-wrap:balance}
  .v-legenda.on{opacity:1;transform:none}
  .v-legenda small{display:block;font-weight:500;font-size:15px;color:#f6e4e7;margin-top:2px}
  .v-cartaz{position:fixed;inset:0;z-index:10000;background:#f6f0eb;display:grid;place-content:center;justify-items:center;gap:14px;
    text-align:center;opacity:0;transition:opacity .35s;pointer-events:none}
  .v-cartaz.on{opacity:1}
  .v-cartaz svg{width:132px;height:132px;border-radius:30px;box-shadow:0 14px 40px rgb(122 40 55/.28)}
  .v-cartaz h1{margin:10px 0 0;font:500 40px/1.05 ui-serif,"New York",Georgia,serif;color:#2c2325}
  .v-cartaz p{margin:0;font:500 18px/1.4 -apple-system,system-ui,sans-serif;color:#6a5d5e;max-width:280px}
  .v-toque{position:fixed;z-index:9998;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;
    background:rgb(154 60 76/.35);border:2px solid rgb(154 60 76/.8);pointer-events:none;animation:v-t .6s ease-out forwards}
  @keyframes v-t{from{transform:scale(.4);opacity:1}to{transform:scale(1.4);opacity:0}}`;
  document.head.append(s);
  const icone = '<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#f6f0eb"/><path d="M50 16c-15 0-23 13-23 30v38h46V46c0-17-8-30-23-30z" fill="#9a3c4c"/><path d="M50 24c-9 0-15 8-15 20v6h30v-6c0-12-6-20-15-20z" fill="#ad5263"/><path d="M42 34c2-4 5-6 8-6" stroke="#f6e4e7" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
  const l = document.createElement('div'); l.className = 'v-legenda'; document.body.append(l);
  const c = document.createElement('div'); c.className = 'v-cartaz'; document.body.append(c);
  window.legenda = (t, sub = '') => { l.classList.remove('on'); if (t) setTimeout(() => { l.innerHTML = t + (sub ? `<small>${sub}</small>` : ''); l.classList.add('on'); }, 150); };
  window.cartaz = (t, sub) => { if (!t) return c.classList.remove('on'); c.innerHTML = icone + `<h1>${t}</h1><p>${sub}</p>`; c.classList.add('on'); };
  addEventListener('pointerdown', (e) => { const d = document.createElement('div'); d.className = 'v-toque';
    d.style.left = e.clientX / 2 + 'px'; d.style.top = e.clientY / 2 + 'px'; document.body.append(d); setTimeout(() => d.remove(), 700); }, true);
});
"""


def massa_aberta(pasta):
    """Gera a massa (criptografada, como no app) e devolve os dados abertos."""
    arquivo = pasta / 'massa.json'
    subprocess.run(['node', str(RAIZ / 'scripts' / 'gerar-massa.mjs'), str(arquivo)], check=True, cwd=RAIZ, stdout=subprocess.DEVNULL)
    codigo = ("import { readFile } from 'node:fs/promises';"
              f"import {{ descriptografarBackup }} from '{(RAIZ / 'web/src/dominio/backup.js').as_uri()}';"
              f"process.stdout.write(JSON.stringify(await descriptografarBackup(await readFile('{arquivo}', 'utf8'), 'massa-de-testes')));")
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', codigo], check=True, capture_output=True, text=True).stdout)


def esperar_porta(porta, limite=30):
    fim = time.monotonic() + limite
    while time.monotonic() < fim:
        try:
            socket.create_connection(('localhost', porta), timeout=0.5).close()
            return
        except OSError:
            time.sleep(0.2)
    sys.exit(f'O Vite não abriu a porta {porta}.')


def gravar(dados, pasta):
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 780, 'height': 1688}, record_video_dir=str(pasta),
                            record_video_size={'width': 780, 'height': 1688})
        t0 = time.monotonic()
        pg = ctx.new_page()
        pg.add_init_script(EXTRAS)
        pg.goto(f'http://localhost:{PORTA}/'); pg.wait_for_load_state('networkidle')
        pg.evaluate(SEMEAR, dados); pg.reload(); pg.wait_for_load_state('networkidle')

        espera = lambda s: pg.wait_for_timeout(int(s * 1000))
        leg = lambda t, sub='': pg.evaluate('([t, s]) => legenda(t, s)', [t, sub])
        tocar = lambda loc: (loc.hover(), espera(0.2), loc.click())
        rolar = lambda sel: pg.locator(sel).first.evaluate("e => e.scrollIntoView({behavior: 'smooth', block: 'center'})")

        pg.evaluate("cartaz('Ateliê das Unhas', 'A agenda da manicure, direto no iPhone')"); espera(0.4)
        inicio = time.monotonic() - t0
        espera(1.4); pg.evaluate("cartaz('')"); espera(0.2)
        # Hoje
        leg('Seu dia de relance', 'Próximos horários livres e a linha do dia'); espera(2.0)
        # Agendar pela sugestão
        leg('Agendar em poucos toques', 'O horário livre já vem sugerido')
        tocar(pg.locator('.horarios-livres__chips button').first); espera(0.7)
        pg.locator('#campo-cliente').select_option(label='Camila Duarte'); espera(0.5)
        rolar('.agendamento__chips'); espera(0.9)
        leg('Encaixe perfeito, sem buracos', 'Os horários em destaque encostam nos atendimentos'); espera(1.2)
        tocar(pg.get_by_role('button', name='Salvar')); espera(0.4)
        # Agenda
        leg('Agenda da semana', 'Vagas, bloqueios e o que cabe em cada espaço')
        tocar(pg.locator('nav button', has_text='Agenda')); espera(0.4)
        tocar(pg.locator('.semana__dia').nth(2)); espera(1.9)
        # Finanças
        leg('Painel financeiro', 'Receita dos atendimentos concluídos')
        tocar(pg.locator('nav button', has_text='Finanças')); espera(1.2)
        rolar('.grafico-pizza'); espera(0.6)
        tocar(pg.locator('.grafico-pizza__item').first); espera(1.1)
        pg.evaluate("document.querySelector('h1').scrollIntoView({behavior: 'smooth'})"); espera(0.4)
        leg('Semana, mês, trimestre, semestre e ano')
        tocar(pg.get_by_role('radio', name='Ano')); espera(1.6)
        leg(''); pg.evaluate("cartaz('Ateliê das Unhas', 'Clientes, serviços, pacotes e finanças · 100% no seu iPhone')"); espera(1.8)

        bruto = pg.video.path()
        ctx.close(); b.close()
        return bruto, inicio


def main():
    with tempfile.TemporaryDirectory() as tmp:
        pasta = Path(tmp)
        dados = massa_aberta(pasta)
        vite = subprocess.Popen(['npx', 'vite', '--port', str(PORTA), '--strictPort'], cwd=RAIZ,
                                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            esperar_porta(PORTA)
            bruto, inicio = gravar(dados, pasta)
        finally:
            vite.terminate()
        SAIDA.parent.mkdir(exist_ok=True)
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-ss', f'{max(inicio - 0.4, 0):.2f}', '-i', bruto,
                        '-t', str(DURACAO), '-vf', 'fps=30,format=yuv420p', '-c:v', 'libopenh264', '-b:v', '3M',
                        '-movflags', '+faststart', str(SAIDA)], check=True)
    print(f'Vídeo: {SAIDA.relative_to(RAIZ)}')


if __name__ == '__main__':
    main()
