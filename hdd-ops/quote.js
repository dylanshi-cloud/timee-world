(() => {
  const rows = document.getElementById('quote-rows');
  if (!rows) return;
  const taxMode = document.getElementById('q-taxmode');
  const VAT = 0.13;

  const fmt = (n) => '¥' + Math.round(n).toLocaleString('zh-CN');
  const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) && n > 0 ? n : 0; };

  const noInput = document.getElementById('q-no');
  const dateInput = document.getElementById('q-date');
  const now = new Date();
  const ymd = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('');
  noInput.value = `Q-${ymd}-${String(Math.floor(Math.random() * 900) + 100)}`;
  dateInput.value = now.toISOString().slice(0, 10);

  function recalc() {
    let sum = 0;
    rows.querySelectorAll('.quote-row').forEach((tr) => {
      const qty = num(tr.querySelector('.q-qty').value);
      const price = num(tr.querySelector('.q-price').value);
      const line = qty * price;
      const cell = tr.querySelector('.q-sub');
      cell.textContent = qty > 0 && price > 0 ? fmt(line) : '—';
      sum += line;
    });
    const incl = taxMode.value === 'incl';
    const net = incl ? sum / (1 + VAT) : sum;
    const vat = sum - net;
    const total = incl ? sum : sum * (1 + VAT);
    document.getElementById('t-net').textContent = sum ? fmt(net) : '—';
    document.getElementById('t-vat').textContent = sum ? fmt(vat) : '—';
    document.getElementById('t-total').textContent = sum ? fmt(total) : '—';
  }

  rows.addEventListener('input', recalc);
  rows.addEventListener('change', recalc);
  taxMode.addEventListener('change', recalc);
  recalc();
})();
