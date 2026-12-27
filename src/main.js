import { stages, getStage, visibleItems, summarize, money } from './model.js';
import { icon } from './icons.js';
import { documentsPage, payerPage, payerFields } from './pages.js';

const root = document.querySelector('#app');
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));
const invoiceUrl = new URL('../public/invoice-demo.pdf', import.meta.url).href;
const nav = [
  ['overview', 'Обзор заявки', 'overview'], ['products', 'Товарные позиции', 'list'],
  ['documents', 'Документы', 'file'], ['payer', 'Реквизиты', 'building'],
];
let order;
let stageId = getStage(new URL(location.href).searchParams.get('stage')).id;
let filter = 'all';
let page = 'overview';
let noticeTimer;

function currentPage() {
  const hash = location.hash.slice(1);
  return nav.some(([id]) => id === hash) ? hash : 'overview';
}

function shell() {
  root.innerHTML = `
    <aside class="sidebar">
      <a class="brand" href="#overview" aria-label="Поставка — обзор заявки">
        <span class="brand-mark">${icon('cube', 25)}</span>
        <span><strong>Поставка</strong><small>Кабинет покупателя</small></span>
      </a>
      <div class="nav-caption">РАБОЧЕЕ ПРОСТРАНСТВО</div>
      <nav class="navigation" aria-label="Разделы заявки">
        ${nav.map(([id, label, symbol], i) => `<a href="#${id}" data-nav="${id}" class="nav-link ${i === 0 ? 'selected' : ''}" ${i === 0 ? 'aria-current="location"' : ''}>${icon(symbol)}<span>${label}</span></a>`).join('')}
      </nav>
      <div class="sidebar-bottom"><span class="avatar">УП</span><span><strong>Учебный покупатель</strong><small>Кабинет организации</small></span></div>
    </aside>
    <div class="workspace">
      <header class="topbar">
        <div class="breadcrumbs"><span>Кабинет покупателя</span>${icon('right', 15)}<a href="#overview" data-nav="overview">Заявка № ${escape(order.number)}</a><span id="breadcrumb-page"></span></div>
        <label class="demo-control">${icon('sliders', 17)}<span>Сценарий</span><span class="select-wrap"><select id="stage-select" aria-label="Сценарий обработки заявки">${stages.map((s) => `<option value="${s.id}" ${s.id === stageId ? 'selected' : ''}>${s.label}</option>`).join('')}</select>${icon('chevron', 16)}</span></label>
      </header>
      <main class="main" id="page-content"></main>
    </div>
    <div class="toast" id="copy-notice" role="status" aria-live="polite"></div>`;
}

function heading(kicker, title, description) {
  return `<div class="page-heading"><div class="eyebrow page-eyebrow"><span class="eyebrow-line"></span>${kicker}</div>
    <h1 tabindex="-1">${title}</h1><p>${description}</p></div>`;
}

function overviewPage() {
  document.querySelector('#page-content').innerHTML = `
    ${heading('КАБИНЕТ ПОКУПАТЕЛЯ', `Заявка № ${escape(order.number)}`, 'Статус обработки, подобранные товары и документы по заявке.')}
    <div id="status-region"></div>
    <div class="content-grid">
      <section class="card products-card" id="products" aria-labelledby="products-heading"></section>
      <div class="right-column"><section class="card invoice-card" id="invoice-summary" aria-labelledby="invoice-heading"></section>
        <section class="card payer-card" id="payer-summary" aria-labelledby="payer-heading"></section></div>
    </div>
    <footer class="page-footer">Учебный прототип <span>·</span> Все реквизиты вымышлены</footer>`;
  const items = visibleItems(order, stageId);
  renderStatus(items); renderProducts(items); renderInvoice(items); renderPayer();
}

function renderStatus(items) {
  const stage = getStage(stageId);
  const index = stages.indexOf(stage);
  const stats = summarize(items);
  const percent = Math.round(stats.matched / stats.total * 100);
  document.querySelector('#status-region').innerHTML = `
    <section class="status-card" aria-labelledby="status-heading">
      <div class="status-top">
        <div class="status-copy"><div class="status-kicker"><span class="status-icon">${icon('activity', 17)}</span><span>Статус заявки</span><span class="badge badge-${stageId}"><i></i>${stage.badge}</span></div>
          <h2 id="status-heading">${stage.title}</h2><p>${stage.description}</p></div>
        <div class="progress-summary"><div class="ring" style="--progress:${percent}%" role="img" aria-label="Подобрано ${percent}%"><span>${percent}%</span></div>
          <div><strong>Подобрано</strong><small>${stats.matched} из ${stats.total} позиций</small></div></div>
      </div>
      <ol class="steps" aria-label="Этапы обработки">
        ${stages.map((s, i) => `<li class="step ${i < index ? 'done' : i === index ? 'current' : 'upcoming'}" ${i === index ? 'aria-current="step"' : ''}>
          <span class="step-number">${i < index ? icon('check', 16) : i + 1}</span><span class="step-copy"><strong>${s.label}</strong><small>${i < index ? 'Пройдено' : i === index ? 'Сейчас' : 'Далее'}</small></span></li>`).join('')}
      </ol>
      <div class="action-note">${icon('info', 18)}<span><strong>Что делать вам</strong><span>${stage.action}</span></span></div>
    </section>`;
}

function renderProducts(items) {
  const stats = summarize(items);
  const filtered = items.filter((item) => filter === 'all' || item.status === filter);
  const filters = [['all', 'Все', stats.total], ['matched', 'Подобраны', stats.matched], ['pending', 'Ожидают', stats.pending]];
  document.querySelector('#products').innerHTML = `
    <div class="card-heading products-heading"><div><div class="section-kicker">СОСТАВ ЗАЯВКИ</div><h2 id="products-heading">Товарные позиции</h2></div><span class="count-pill">${stats.total}</span></div>
    <div class="filters" aria-label="Фильтр позиций">${filters.map(([id, label, count]) => `<button type="button" data-filter="${id}" aria-pressed="${filter === id}" class="filter ${filter === id ? 'active' : ''}">${label} <span>${count}</span></button>`).join('')}</div>
    <div class="table-head" aria-hidden="true"><span>Позиция</span><span>Кол-во</span><span>Цена</span><span>Сумма</span></div>
    <div class="product-list">${filtered.length ? filtered.map(productRow).join('') : '<p class="empty">В этой категории пока нет позиций.</p>'}</div>
    <div class="list-foot">${icon('info', 16)}<span>Сроки отгрузки указаны для подобранных товаров.</span></div>`;
}

function productRow(item) {
  const matched = item.status === 'matched';
  return `<article class="product-row ${matched ? '' : 'pending-row'}">
    <div class="product-name"><span class="row-number">${String(item.id).padStart(2, '0')}</span><div>
      <div class="client-name">${escape(item.clientName)}</div>
      ${matched ? `<div class="supplier"><span class="supplier-label">Предложение</span>${escape(item.supplierName)}</div>
      <div class="shipping">${icon('truck', 14)}<span>${escape(item.shippingEta ?? 'Срок уточняется')}</span></div>` : `<span class="pending-label">${icon('clock', 14)} Ожидает подбора</span><div class="pending-text">Цена и срок появятся после подбора.</div>`}
    </div></div>
    <div class="number-cell"><span class="mobile-label">Кол-во</span>${escape(item.quantity)} ${escape(item.unit)}</div>
    <div class="number-cell ${matched ? '' : 'unpriced'}"><span class="mobile-label">Цена</span>${matched ? money(item.unitPriceKopecks) : '—'}</div>
    <div class="number-cell line-total ${matched ? '' : 'unpriced'}"><span class="mobile-label">Сумма</span>${matched ? money(item.lineTotalKopecks) : '—'}</div>
  </article>`;
}

function renderInvoice(items) {
  const stats = summarize(items);
  const available = stageId !== 'received';
  document.querySelector('#invoice-summary').innerHTML = `
    <div class="section-kicker">ДОКУМЕНТЫ</div><div class="invoice-title"><h2 id="invoice-heading">Счёт</h2><span class="file-icon">${icon('file', 21)}</span></div>
    ${available ? `<div class="invoice-id">№ ${escape(order.invoice.number)} <span class="pdf-tag">PDF</span></div>
      <div class="invoice-amount">${money(stats.totalKopecks)}</div><p class="invoice-caption">За ${stats.matched} подобранных позиций</p>
      <div class="estimate-note">${icon('info', 16)}<span>${stageId === 'offer' ? 'Одна позиция не включена в счёт. Её стоимость будет известна после подбора.' : 'Предварительная сумма. После подбора оставшейся позиции итог может измениться.'}</span></div>
      <a class="download-button" href="${invoiceUrl}" download="${escape(order.invoice.filename)}">${icon('download', 18)} Скачать счёт</a>
      <a class="summary-link" href="#documents" data-nav="documents">Посмотреть счёт ${icon('right', 15)}</a>
      <div class="payment-line">${icon('wallet', 16)}<span>Оплата</span><strong>Не оплачен</strong></div>` : `
      <p class="invoice-caption">Счёт появится после подбора товаров.</p><div class="estimate-note">${icon('clock', 16)}<span>Документ ещё не подготовлен.</span></div>
      <div class="payment-line">${icon('wallet', 16)}<span>Оплата</span><strong>Не начата</strong></div>`}
    <p class="training-note">Учебный счёт. Не для реальных платежей.</p>`;
}

function renderPayer() {
  const p = order.payer;
  document.querySelector('#payer-summary').innerHTML = `
    <div class="section-kicker">ПЛАТЕЛЬЩИК</div><h2 id="payer-heading">Реквизиты</h2>
    <div class="payer-name">${icon('building', 19)}<strong>${escape(p.name)}</strong></div>
    <p class="invoice-caption">ИНН ${escape(p.inn)} · КПП ${escape(p.kpp)}</p>
    <a class="summary-link" href="#payer" data-nav="payer">Все реквизиты ${icon('right', 15)}</a>`;
}

function renderPage({ scroll = false } = {}) {
  page = currentPage();
  selectNav(page);
  const crumb = document.querySelector('#breadcrumb-page');
  crumb.innerHTML = page === 'documents' || page === 'payer'
    ? `${icon('right', 15)}<strong>${nav.find(([id]) => id === page)[1]}</strong>` : '';
  const content = document.querySelector('#page-content');
  if (page === 'documents') {
    content.innerHTML = documentsPage(order, visibleItems(order, stageId), stageId, { escape, heading, invoiceUrl });
  } else if (page === 'payer') {
    content.innerHTML = payerPage(order, { escape, heading });
  } else {
    overviewPage();
  }
  if (scroll) requestAnimationFrame(() => {
    if (page === 'products') document.querySelector('#products')?.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: 'instant' });
    document.querySelector('#page-content h1')?.focus({ preventScroll: true });
  });
}

async function copyDetails(key) {
  const p = order.payer;
  if (key !== 'all' && !payerFields.some(([field]) => field === key)) return;
  const value = key === 'all' ? payerFields.map(([field, label]) => `${label}: ${p[field]}`).join('\n') : p[key];
  let success = false;
  try { await navigator.clipboard.writeText(value); success = true; }
  catch {
    const field = document.createElement('textarea');
    field.value = value; field.className = 'clipboard-helper'; document.body.append(field); field.select();
    try { success = document.execCommand('copy'); } catch { success = false; } finally { field.remove(); }
  }
  const notice = document.querySelector('#copy-notice');
  notice.textContent = success ? 'Реквизиты скопированы' : 'Не удалось скопировать. Выделите текст вручную.';
  notice.classList.add('visible');
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => notice.classList.remove('visible'), 2800);
}

function selectNav(id) {
  document.querySelectorAll('[data-nav]').forEach((link) => {
    const active = link.dataset.nav === id;
    link.classList.toggle('selected', active);
    if (active) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  });
}

async function start() {
  try {
    const response = await fetch(new URL('../data/order.json', import.meta.url));
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    order = await response.json();
    shell(); renderPage({ scroll: Boolean(location.hash) });
    root.addEventListener('change', (event) => {
      if (event.target.id !== 'stage-select') return;
      stageId = getStage(event.target.value).id; filter = 'all';
      const url = new URL(location.href); url.searchParams.set('stage', stageId);
      history.replaceState(null, '', url); renderPage();
    });
    root.addEventListener('click', (event) => {
      const button = event.target.closest('[data-filter]');
      if (button) {
        filter = button.dataset.filter; renderProducts(visibleItems(order, stageId));
        document.querySelector(`[data-filter="${filter}"]`)?.focus();
      }
      const copy = event.target.closest('[data-copy]');
      if (copy) { void copyDetails(copy.dataset.copy); return; }
      const link = event.target.closest('[data-nav], .brand');
      if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        const id = link.dataset.nav || 'overview';
        if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
        renderPage({ scroll: true });
      }
    });
    window.addEventListener('popstate', () => renderPage({ scroll: true }));
    window.addEventListener('hashchange', () => renderPage({ scroll: true }));
  } catch (error) {
    console.error(error);
    root.innerHTML = '<div class="load-error"><h1>Не удалось загрузить заявку</h1><p>Проверьте соединение и попробуйте ещё раз.</p><button type="button">Повторить</button></div>';
    root.querySelector('button').addEventListener('click', () => location.reload());
  }
}

start();
