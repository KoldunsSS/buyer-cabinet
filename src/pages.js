import { summarize, money } from './model.js';
import { icon } from './icons.js';

export const payerFields = [
  ['name', 'Наименование организации'], ['inn', 'ИНН'], ['kpp', 'КПП'],
  ['address', 'Адрес'], ['email', 'Электронная почта'],
];

export function documentsPage(order, items, stageId, { escape, heading, invoiceUrl }) {
  const matched = items.filter((item) => item.status === 'matched');
  const stats = summarize(items);
  return `
    ${heading('ЗАЯВКА № ' + escape(order.number), 'Документы по заявке', 'Просмотрите счёт и скачайте оригинал в формате PDF.')}
    ${stageId === 'received' ? `<section class="card empty-document"><span class="file-icon">${icon('clock', 22)}</span>
      <h2>Счёт ещё не подготовлен</h2><p>Документ появится после подбора товаров.</p>
      <a class="secondary-button" href="#overview" data-nav="overview">${icon('arrow', 17)} К обзору заявки</a></section>` : `
    <section class="card document-toolbar" aria-label="Действия со счётом">
      <div class="document-identity"><span class="document-icon">${icon('file', 24)}</span><div>
        <strong>Счёт № ${escape(order.invoice.number)}</strong><small>PDF · ${stats.matched} позиций · ${money(stats.totalKopecks)}</small></div></div>
      <div class="document-actions"><a class="secondary-button" href="${invoiceUrl}" target="_blank" rel="noopener">${icon('external', 17)} Открыть PDF</a>
        <a class="primary-button" href="${invoiceUrl}" download="${escape(order.invoice.filename)}">${icon('download', 18)} Скачать PDF</a></div>
    </section>
    <div class="preview-heading"><h2>Предпросмотр счёта</h2><span class="pdf-tag">PDF</span></div>
    <section class="preview-surface" aria-label="Предпросмотр учебного счёта">
      <div class="invoice-paper">
        <div class="paper-top"><div><div class="section-kicker">УЧЕБНЫЙ ДОКУМЕНТ</div><h2>Счёт № ${escape(order.invoice.number)}</h2></div>
          <span class="paper-badge">Не оплачен</span></div>
        <p class="paper-warning">Вымышленные данные. Не для реальных платежей.</p>
        <dl class="paper-parties"><div><dt>Поставщик</dt><dd>ООО Учебный поставщик</dd></div>
          <div><dt>Плательщик</dt><dd>${escape(order.payer.name)}</dd></div>
          <div><dt>ИНН / КПП</dt><dd>${escape(order.payer.inn)} / ${escape(order.payer.kpp)}</dd></div>
          <div><dt>Адрес</dt><dd>${escape(order.payer.address)}</dd></div></dl>
        <div class="paper-table-head"><span>Товар поставщика</span><span>Кол-во</span><span>Цена</span><span>Сумма</span></div>
        <div class="paper-lines">${matched.map((item) => `<div class="paper-line"><strong>${escape(item.supplierName)}</strong>
          <span><i>Кол-во</i>${escape(item.quantity)} ${escape(item.unit)}</span>
          <span><i>Цена</i>${money(item.unitPriceKopecks)}</span><span><i>Сумма</i>${money(item.lineTotalKopecks)}</span></div>`).join('')}</div>
        <div class="paper-total"><span>Итого по подобранным позициям</span><strong>${money(stats.totalKopecks)}</strong></div>
        <p class="paper-foot">Одна позиция ожидает подбора и не включена в счёт. Итог может измениться.</p>
      </div>
    </section>`}`;
}

export function payerPage(order, { escape, heading }) {
  const p = order.payer;
  return `
    ${heading('ЗАЯВКА № ' + escape(order.number), 'Реквизиты плательщика', 'Данные организации, указанные в заявке и учебном счёте.')}
    <section class="card details-card" aria-label="Данные плательщика">
      <div class="details-header"><div class="document-identity"><span class="document-icon">${icon('building', 24)}</span>
        <div><strong>${escape(p.name)}</strong><small>Плательщик по заявке</small></div></div>
        <button type="button" class="secondary-button" data-copy="all">${icon('copy', 17)} Скопировать всё</button></div>
      <dl class="details-list">${payerFields.map(([key, label]) => `<div><dt>${label}</dt><dd>${escape(p[key])}
        <button type="button" class="copy-field" data-copy="${key}" aria-label="Скопировать: ${label}" title="Скопировать: ${label}">${icon('copy', 18)}</button></dd></div>`).join('')}</dl>
      <p class="details-note">${icon('info', 17)} ${escape(p.note)}</p>
    </section>
    <a class="summary-link back-link" href="#overview" data-nav="overview">${icon('arrow', 16)} Вернуться к заявке</a>`;
}
