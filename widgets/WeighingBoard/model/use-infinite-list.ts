import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Постраничная подгрузка списка при прокрутке страницы к нижней границе.
 *
 * В отличие от скроллируемого контейнера, здесь используется
 * IntersectionObserver на «sentinel»-элементе (пустой div в конце
 * отрендеренных элементов). Когда пользователь прокручивает страницу
 * и sentinel попадает в область видимости, подгружаются следующие элементы.
 * Это позволяет списку растягиваться на всю высоту без собственного скролла,
 * а скролл делать на уровне страницы — в том числе находясь курсором на таблице.
 *
 * @param totalCount общее количество элементов в отфильтрованном списке
 * @param step       шаг подгрузки (по умолчанию 10)
 * @param resetKey   ключ, при изменении которого счётчик сбрасывается (поисковый запрос)
 */
export function useInfiniteList(
  totalCount: number,
  step = 10,
  resetKey?: string,
) {
  const [visibleCount, setVisibleCount] = useState(step);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVisibleCount(step);
  }, [resetKey, step]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    if (visibleCount >= totalCount) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + step, totalCount));
        }
      },
      { root: null },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [visibleCount, totalCount, step]);

  const reset = useCallback(() => setVisibleCount(step), [step]);

  return { scrollRef: sentinelRef, visibleCount, reset };
}
