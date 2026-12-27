export const stages = [
  {
    id: 'received', label: 'Получена', short: 'Заявка зарегистрирована',
    title: 'Заявка получена', badge: 'Новая заявка',
    description: 'Мы зарегистрировали заявку. Следующий шаг — подобрать товары поставщиков и проверить сроки.',
    action: 'С вашей стороны ничего не требуется. Мы начнём подбор.',
  },
  {
    id: 'matching', label: 'Подбор товаров', short: 'Проверяем предложения',
    title: 'Подбираем товары', badge: 'В работе',
    description: 'Подбираем аналоги и уточняем условия поставки. По 9 из 10 позиций предложение уже найдено.',
    action: 'Действий не требуется. Счёт по подобранным позициям уже доступен.',
  },
  {
    id: 'offer', label: 'Предложение', short: 'Счёт доступен',
    title: 'Предложение подготовлено', badge: 'Можно проверить',
    description: 'Предложение по 9 подобранным позициям готово. По одной позиции подбор продолжается отдельно.',
    action: 'Проверьте счёт по 9 позициям. Для уточнений свяжитесь с менеджером вашей компании.',
  },
];

export function getStage(id) {
  return stages.find((stage) => stage.id === id) ?? stages[1];
}

export function visibleItems(order, stageId) {
  if (stageId !== 'received') return order.items;
  return order.items.map((item) => ({
    ...item, supplierName: null, supplierSku: null, unitPriceKopecks: null,
    lineTotalKopecks: null, shippingEta: null, status: 'pending',
  }));
}

export function summarize(items) {
  const matched = items.filter((item) => item.status === 'matched');
  return {
    total: items.length, matched: matched.length, pending: items.length - matched.length,
    totalKopecks: matched.reduce((sum, item) => sum + item.lineTotalKopecks, 0),
  };
}

const rubles = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
export function money(kopecks) {
  return kopecks == null ? '—' : `${rubles.format(kopecks / 100)} ₽`;
}
