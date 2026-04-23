/* ══════════════════════════════════════════
   TEF SCOPE — Portal de Acesso (VERSÃO MELHORADA)
   ══════════════════════════════════════════ */

// ──────────────────────────────────────────
// CONFIG
// ──────────────────────────────────────────

const CONFIG = {
  senha: "8963",
  sheetId: "1UUH4a_FCnIJ2qzTIyJdT6ndK4NCaQvJ3zY2qVj2FAjg",
  sheetName: "Códigos",
  intervalo: 60000,
};

// URL do Google Sheets
const SHEET_URL = () =>
  `https://docs.google.com/spreadsheets/d/${CONFIG.sheetId}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(CONFIG.sheetName)}&t=${Date.now()}`;


// ──────────────────────────────────────────
// ESTADO
// ──────────────────────────────────────────

let codigoAtual = null;
let timerPolling = null;


// ──────────────────────────────────────────
// ELEMENTOS
// ──────────────────────────────────────────

const els = {
  loginScreen: document.getElementById('login-screen'),
  mainScreen: document.getElementById('main-screen'),
  pinInput: document.getElementById('pin-input'),
  btnEntrar: document.getElementById('btn-entrar'),
  btnSair: document.getElementById('btn-sair'),
  errorMsg: document.getElementById('error-msg'),
  codigoDisplay: document.getElementById('codigo-display'),
  metaHorario: document.getElementById('meta-horario'),
  statusBadge: document.getElementById('status-badge'),
  statusText: document.getElementById('status-text'),
  btnCopiar: document.getElementById('btn-copiar'),
};


// ──────────────────────────────────────────
// LOGIN
// ──────────────────────────────────────────

function tentarLogin() {
  const val = els.pinInput.value.trim();

  if (val === CONFIG.senha) {
    els.loginScreen.hidden = true;
    els.mainScreen.hidden = false;

    buscarCodigo(); // primeira chamada imediata
    timerPolling = setInterval(buscarCodigo, CONFIG.intervalo);

  } else {
    els.pinInput.classList.add('error');
    els.errorMsg.textContent = 'Senha incorreta.';
    setTimeout(() => els.pinInput.classList.remove('error'), 600);
  }
}

function sair() {
  clearInterval(timerPolling);
  timerPolling = null;
  codigoAtual = null;

  els.mainScreen.hidden = true;
  els.loginScreen.hidden = false;
  els.pinInput.value = '';
  els.errorMsg.textContent = '';

  mostrarVazio();
}

els.btnEntrar.addEventListener('click', tentarLogin);
els.pinInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') tentarLogin();
});
els.btnSair.addEventListener('click', sair);


// ──────────────────────────────────────────
// BUSCA DO CÓDIGO
// ──────────────────────────────────────────

async function buscarCodigo() {
  try {
    console.log("[TEF] Buscando código...");

    const res = await fetch(SHEET_URL());

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const raw = await res.text();

    // DEBUG IMPORTANTE
    console.log("[TEF] RAW:", raw.substring(0, 200));

    // Limpa wrapper do Google
    const json = JSON.parse(
      raw.replace(/^[^(]+\(/, '').replace(/\);?\s*$/, '')
    );

    const rows = json?.table?.rows;

    if (!rows || rows.length === 0) {
      console.warn("[TEF] Planilha vazia");
      mostrarVazio();
      return;
    }

    // Última linha válida (de trás pra frente)
    let ultimaValida = null;

    for (let i = rows.length - 1; i >= 0; i--) {
      const linha = rows[i].c;
      const codigo = linha?.[2]?.v;

      if (codigo) {
        ultimaValida = linha;
        break;
      }
    }

    if (!ultimaValida) {
      console.warn("[TEF] Nenhum código encontrado");
      mostrarVazio();
      return;
    }

    const dataVal = ultimaValida[0]?.v ?? '';
    const codigo = String(ultimaValida[2]?.v ?? '').trim();

    if (!codigo) {
      mostrarVazio();
      return;
    }

    // Atualiza UI
    codigoAtual = codigo;
    els.codigoDisplay.textContent = codigo;
    els.codigoDisplay.classList.remove('loading');

    els.metaHorario.textContent = formatarData(dataVal);

    els.btnCopiar.disabled = false;

    els.statusBadge.className = 'status-badge ativo';
    els.statusText.textContent = 'Disponível';

    console.log("[TEF] Código atualizado:", codigo);

  } catch (err) {
    console.error("[TEF] ERRO:", err);

    els.metaHorario.textContent = 'Erro ao carregar';
    els.statusText.textContent = 'Erro';
  }
}


// ──────────────────────────────────────────
// HELPERS
// ──────────────────────────────────────────

function mostrarVazio() {
  codigoAtual = null;
  els.codigoDisplay.textContent = '------';
  els.codigoDisplay.classList.add('loading');
  els.metaHorario.textContent = '—';
  els.btnCopiar.disabled = true;
  els.statusBadge.className = 'status-badge vazio';
  els.statusText.textContent = 'Aguardando';
}

function formatarData(val) {
  if (!val) return '—';

  const match = String(val).match(/Date\((\d+),(\d+),(\d+)(?:,(\d+),(\d+))?\)/);

  if (match) {
    const [, y, m, d, h = 0, min = 0] = match.map(Number);
    return formatLocalDate(new Date(y, m, d, h, min));
  }

  const date = new Date(val);
  if (!isNaN(date)) return formatLocalDate(date);

  return String(val);
}

function formatLocalDate(date) {
  return date.toLocaleString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit'
  });
}


// ──────────────────────────────────────────
// COPIAR
// ──────────────────────────────────────────

els.btnCopiar.addEventListener('click', async () => {
  if (!codigoAtual) return;

  try {
    await navigator.clipboard.writeText(codigoAtual);
    setCopiado();
  } catch {
    fallbackCopy();
  }
});

function fallbackCopy() {
  const ta = document.createElement('textarea');
  ta.value = codigoAtual;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
  setCopiado();
}

function setCopiado() {
  const btn = els.btnCopiar;

  btn.textContent = "Copiado!";
  btn.classList.add("copied");

  setTimeout(() => {
    btn.textContent = "Copiar código";
    btn.classList.remove("copied");
  }, 2000);
}