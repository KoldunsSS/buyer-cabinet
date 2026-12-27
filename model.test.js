import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stages, getStage, visibleItems, summarize, money } from '../src/model.js';

const order = JSON.parse(await readFile(new URL('../data/order.json', import.meta.url), 'utf8'));

test('учебные строки и итог согласованы', () => {
  assert.equal(order.items.length, 10);
  for (const item of order.items.filter((item) => item.status === 'matched')) {
    assert.equal(item.quantity * item.unitPriceKopecks, item.lineTotalKopecks);
  }
  assert.deepEqual(summarize(order.items), { total: 10, matched: 9, pending: 1, totalKopecks: 13178600 });
  assert.equal(summarize(order.items).totalKopecks, order.totalKopecks);
  const pending = order.items.find((item) => item.status === 'pending');
  assert.equal(pending.unitPriceKopecks, null);
  assert.equal(pending.lineTotalKopecks, null);
});

test('сценарии скрывают предложения до подбора и не меняют исходные данные', () => {
  assert.deepEqual(stages.map((s) => s.id), ['received', 'matching', 'offer']);
  assert.equal(getStage('unknown').id, 'matching');
  assert.equal(summarize(visibleItems(order, 'received')).matched, 0);
  assert.equal(summarize(visibleItems(order, 'matching')).matched, 9);
  assert.equal(summarize(visibleItems(order, 'offer')).pending, 1);
  assert.equal(summarize(order.items).matched, 9);
});

test('неизвестная цена не превращается в ноль', () => {
  assert.equal(money(null), '—');
  assert.match(money(13178600), /131\s786\s₽/u);
});
