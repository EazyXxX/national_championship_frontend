import { headers } from 'next/headers';
import { FightDesk } from '@/widgets/FightDesk';

/**
 * Мобильный ли это клиент. На сервере вьюпорт неизвестен, поэтому ширину не
 * измерить; по заголовкам берём только грубый признак телефона. Он нужен, чтобы
 * экран боя отрисовался полноэкранным оверлеем уже в первом кадре: иначе refresh
 * или диплинк без `?fullscreen=1` показывал обычную страницу в обвязке админки, и
 * бой «разворачивался» только после гидратации.
 */
function isMobileRequest(h: Headers): boolean {
  const mobileHint = h.get('sec-ch-ua-mobile');
  if (mobileHint) return mobileHint.includes('?1');
  return /Android|iPhone|iPod|Mobile/i.test(h.get('user-agent') ?? '');
}

export default async function FightPage() {
  const requestHeaders = await headers();
  return <FightDesk initialMobile={isMobileRequest(requestHeaders)} />;
}
