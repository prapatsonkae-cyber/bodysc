/* ==========================================================
   Body Scent — shared script (all pages)
   Runs only the parts that match elements on the current page.
   ========================================================== */

const APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbyBZJcEac2vh0MHxNK3TZAY94zhrWJLVeZ87I7401eGM-QyAah4RQGaN0kN-gnDaYFa/exec';

const CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vR-NDj2g1taW8npD20D02ucU10Xnh1P9vrrj1ZjI1Qy31DksFtCcxRaKRgwg9yKlyuE9k7XS5plLPBH/pub?gid=0&single=true&output=csv';

const MOODS = [
  { key: 'all', label: 'ทั้งหมด' },
  { key: 'fresh', label: 'Fresh' },
  { key: 'sweet', label: 'Sweet' },
  { key: 'confident', label: 'Confident' },
  { key: 'romance', label: 'Romance' }
];

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('product-list')) initProductPage();
  if (document.getElementById('orderForm')) initOrderPage();
  if (document.querySelector('#ordersTable tbody')) initAdminPage();
});

/* ---------- Helpers ---------- */

function formatPrice(n) {
  return Number(n).toLocaleString('th-TH');
}

/* ==========================================================
   1) product.html — product cards + mood filter
   ========================================================== */

function initProductPage() {
  const list = document.getElementById('product-list');
  const filterBar = document.getElementById('filter-bar');
  let products = [];

  const params = new URLSearchParams(window.location.search);
  const requested = (params.get('mood') || 'all').toLowerCase();
  let currentMood = MOODS.some(m => m.key === requested) ? requested : 'all';

  function buildFilterBar() {
    if (!filterBar) return;
    filterBar.innerHTML = '';
    MOODS.forEach(m => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-btn';
      btn.dataset.filter = m.key;
      if (m.key !== 'all') btn.dataset.mood = m.key; // lets CSS color the active underline
      btn.textContent = m.label;
      btn.addEventListener('click', () => {
        currentMood = m.key;
        updateActive();
        render();
      });
      filterBar.appendChild(btn);
    });
    updateActive();
  }

  function updateActive() {
    if (!filterBar) return;
    filterBar.querySelectorAll('.filter-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === currentMood);
    });
  }

  function createCard(p) {
    const card = document.createElement('article');
    card.className = 'product-card';
    card.dataset.mood = p.mood;

    const img = document.createElement('img');
    img.className = 'product-card__image';
    img.src = p.image;
    img.alt = p.name;
    img.loading = 'lazy';

    const body = document.createElement('div');
    body.className = 'product-card__body';

    const moodLabel = document.createElement('div');
    moodLabel.className = 'product-card__mood';
    const dot = document.createElement('span');
    dot.className = 'mood-dot';
    const moodInfo = MOODS.find(m => m.key === p.mood);
    moodLabel.append(dot, moodInfo ? moodInfo.label : p.mood);

    const name = document.createElement('h3');
    name.className = 'product-card__name';
    name.textContent = p.name;

    const meta = document.createElement('div');
    meta.className = 'product-card__meta';
    meta.textContent = p.size || (p.type === 'rollon' ? 'โรลออน' : '');

    const price = document.createElement('div');
    price.className = 'product-card__price';
    price.textContent = formatPrice(p.price) + ' บาท';

    // item name sent to order page = name + size (when size exists)
    const itemName = p.size ? `${p.name} ${p.size}` : p.name;
    const btn = document.createElement('a');
    btn.className = 'btn btn--accent btn--block';
    btn.textContent = 'สั่งซื้อ';
    btn.href =
      'order.html?item=' + encodeURIComponent(itemName) +
      '&price=' + encodeURIComponent(p.price);

    body.append(moodLabel, name, meta, price, btn);
    card.append(img, body);
    return card;
  }

  function render() {
    list.innerHTML = '';
    const shown = currentMood === 'all'
      ? products
      : products.filter(p => p.mood === currentMood);

    if (shown.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'text-center';
      empty.textContent = 'ยังไม่มีสินค้าในหมวดนี้';
      list.appendChild(empty);
      return;
    }
    shown.forEach(p => list.appendChild(createCard(p)));
  }

  buildFilterBar();

  fetch('products.json')
    .then(res => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(data => {
      products = data;
      render();
    })
    .catch(error => {
      console.error(error);
      list.innerHTML = '';
      const msg = document.createElement('p');
      msg.className = 'text-center';
      msg.textContent = 'ไม่สามารถโหลดรายการสินค้าได้ กรุณาลองใหม่อีกครั้ง';
      list.appendChild(msg);
    });
}

/* ==========================================================
   2) order.html — auto-fill from URL + submit to Apps Script
   ========================================================== */

function initOrderPage() {
  const form = document.getElementById('orderForm');
  const itemsEl = document.getElementById('items');
  const totalEl = document.getElementById('total');

  // Fill #items and #total from ?item=...&price=...
  const params = new URLSearchParams(window.location.search);
  const item = params.get('item');
  const price = params.get('price');

  if (item !== null && itemsEl) itemsEl.value = item;
  if (price !== null && totalEl) totalEl.value = price;

  form.addEventListener('submit', event => {
    event.preventDefault();

    const payload = {
      customerName: document.getElementById('customerName').value,
      contact: document.getElementById('contact').value,
      items: document.getElementById('items').value,
      total: document.getElementById('total').value,
      note: document.getElementById('note').value
    };

    fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      body: JSON.stringify(payload)
    })
    .then(() => { window.location.href = 'thankyou.html'; })
    .catch(error => {
      console.error(error);
      alert('เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง');
    });
  });
}

/* ==========================================================
   3) admin.html — read published Google Sheet CSV into a table
   ========================================================== */

// Minimal CSV parser: handles quoted fields, commas/newlines inside quotes, "" escapes
function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1); // strip BOM

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else { inQuotes = false; }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  // last field / row (no trailing newline)
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  // drop fully empty rows
  return rows.filter(r => r.some(cell => cell.trim() !== ''));
}

function initAdminPage() {
  const tbody = document.querySelector('#ordersTable tbody');
  const COLS = 6; // วันเวลา, ชื่อลูกค้า, เบอร์โทร/Line, รายการสินค้า, จำนวนเงินรวม, หมายเหตุ

  function showMessage(text) {
    tbody.innerHTML = '';
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = COLS;
    td.textContent = text;
    tr.appendChild(td);
    tbody.appendChild(tr);
  }

  showMessage('กำลังโหลดข้อมูล...');

  fetch(CSV_URL)
    .then(res => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.text();
    })
    .then(text => {
      const rows = parseCSV(text);
      const dataRows = rows.slice(1).reverse(); // skip header row, newest first

      if (dataRows.length === 0) {
        showMessage('ยังไม่มีรายการสั่งซื้อ');
        return;
      }

      tbody.innerHTML = '';
      dataRows.forEach(r => {
        const tr = document.createElement('tr');
        for (let i = 0; i < COLS; i++) {
          const td = document.createElement('td');
          td.textContent = r[i] !== undefined ? r[i] : '';
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      });
    })
    .catch(error => {
      console.error(error);
      showMessage('ไม่สามารถโหลดข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
    });
}
