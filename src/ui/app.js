import { calcQuote, parseLine } from '../engine/quote.js';
import { formatINR } from '../engine/decimal.js';
import { amountInWords } from '../engine/words.js';

const title = document.getElementById('title');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const RATES = ['0', '5', '12', '18', '28'];

// ---- Create screen state (saving to the phone arrives in Milestone 2) ----
const state = {
  settings: { gstEnabled: true, taxInclusive: false, interState: false, roundOff: false },
  lines: [{ name: '', qty: '1', unit: 'nos', rate: '', discount: '', tax: '18' }],
};

function empty(head, text) {
  return `<div class="card empty"><strong>${esc(head)}</strong><span class="muted">${esc(text)}</span></div>`;
}

const screens = {
  home() {
    return empty('No quotations yet', 'Tap the + button to prepare your first quotation. Your dashboard will fill up as you create quotations.');
  },
  quotes() {
    return empty('No saved quotations', 'Saving and history arrive in the next milestone. For now, use + to calculate a quotation.');
  },
  customers() {
    return empty('No customers yet', 'The customer database arrives in a later milestone.');
  },
  more() {
    return `<div class="card"><h2>QuickQuote AI</h2><p class="muted">Version 0.1 (early build). Works offline. Nothing you type is sent anywhere.</p>
      <div class="notice">Tax settings and calculations must be verified by the business owner or an accountant before issuing a quotation.</div></div>`;
  },
  create() {
    const s = state.settings;
    const toggle = (key, text) => `<label><input type="checkbox" data-set="${key}" ${s[key] ? 'checked' : ''}> ${text}</label>`;
    return `<div class="card toggles"><h2>Tax settings</h2>
      ${toggle('gstEnabled', 'GST enabled')}
      ${toggle('taxInclusive', 'Prices include GST')}
      ${toggle('interState', 'Customer in another state (IGST)')}
      ${toggle('roundOff', 'Round total to nearest rupee')}</div>
      <div id="lines"></div>
      <div class="row" style="margin-bottom:12px"><button class="btn alt" id="add">+ Add item</button></div>
      <div id="result"></div>`;
  },
};

function renderLines() {
  const host = document.getElementById('lines');
  host.innerHTML = state.lines.map((l, i) => `<div class="card" data-i="${i}">
    <div class="row"><h2>Item ${i + 1}</h2>${state.lines.length > 1 ? `<button class="btn danger" data-del="${i}">Remove</button>` : ''}</div>
    <label for="n${i}">Description</label><input id="n${i}" data-f="name" value="${esc(l.name)}" placeholder="e.g. Copper cable 2.5 sq mm">
    <div class="grid">
      <div><label for="q${i}">Quantity</label><input id="q${i}" data-f="qty" inputmode="decimal" value="${esc(l.qty)}"></div>
      <div><label for="u${i}">Unit</label><input id="u${i}" data-f="unit" value="${esc(l.unit)}"></div>
      <div><label for="r${i}">Rate (₹)</label><input id="r${i}" data-f="rate" inputmode="decimal" value="${esc(l.rate)}"></div>
      <div><label for="d${i}">Discount %</label><input id="d${i}" data-f="discount" inputmode="decimal" value="${esc(l.discount)}"></div>
    </div>
    <label for="t${i}">GST %</label><select id="t${i}" data-f="tax">${RATES.map((r) => `<option ${r === l.tax ? 'selected' : ''}>${r}</option>`).join('')}</select>
  </div>`).join('');
}

function renderResult() {
  const host = document.getElementById('result');
  let parsed;
  try {
    parsed = state.lines.map((l, i) => parseLine(l, i + 1));
  } catch (e) {
    host.innerHTML = `<div class="card"><p class="err" role="alert">${esc(e.message)}</p></div>`;
    return;
  }
  const q = calcQuote(parsed, state.settings);
  const row = (a, b) => `<tr><td>${a}</td><td>₹ ${formatINR(b)}</td></tr>`;
  const tax = state.settings.gstEnabled
    ? (state.settings.interState ? (q.igst ? row('IGST', q.igst) : '') : (q.cgst || q.sgst ? row('CGST', q.cgst) + row('SGST', q.sgst) : ''))
    : '';
  host.innerHTML = `<div class="card"><h2>Totals</h2><table class="totals">
    ${row('Subtotal', q.subtotal)}${q.discount ? row('Discount', -q.discount).replace('₹ -', '- ₹ ') : ''}
    ${state.settings.gstEnabled ? row('Taxable value', q.taxable) : ''}${tax}
    ${q.roundOff ? row('Round off', q.roundOff < 0n ? -q.roundOff : q.roundOff).replace('<td>₹', `<td>${q.roundOff < 0n ? '- ' : ''}₹`) : ''}
    <tr class="grand"><td>Grand total</td><td>₹ ${formatINR(q.grandTotal)}</td></tr></table>
    <p class="muted">${esc(amountInWords(q.grandTotal))}</p></div>`;
}

function onInput(e) {
  const t = e.target;
  if (t.dataset.set) { state.settings[t.dataset.set] = t.checked; renderResult(); return; }
  const card = t.closest('[data-i]');
  if (card && t.dataset.f) { state.lines[Number(card.dataset.i)][t.dataset.f] = t.value; renderResult(); }
}
function onClick(e) {
  const t = e.target;
  if (t.id === 'add') { state.lines.push({ name: '', qty: '1', unit: 'nos', rate: '', discount: '', tax: '18' }); renderLines(); renderResult(); }
  if (t.dataset.del !== undefined) {
    if (confirm('Remove this item?')) { state.lines.splice(Number(t.dataset.del), 1); renderLines(); renderResult(); }
  }
}

const TITLES = { home: 'Home', quotes: 'Quotations', create: 'New quotation', customers: 'Customers', more: 'More' };
function go(tab) {
  const old = document.getElementById('screen');
  const el = old.cloneNode(false);
  old.replaceWith(el);
  el.innerHTML = screens[tab]();
  title.textContent = TITLES[tab];
  document.querySelectorAll('.bottom button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  if (tab === 'create') {
    renderLines(); renderResult();
    el.addEventListener('input', onInput); el.addEventListener('change', onInput); el.addEventListener('click', onClick);
  }
  el.focus({ preventScroll: true });
}

document.querySelector('.bottom').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tab]');
  if (b) go(b.dataset.tab);
});
go('home');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
