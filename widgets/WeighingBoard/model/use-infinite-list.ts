import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Постраничная подгрузка списка при прокрутке контейнера к нижней границе.
 *
 * @param totalCount общее количество элементов в отфильтрованном списке
 * @param step       шаг подгрузки (по умолчанию 10)
 * @param resetKey   ключ, при изменении которого счётчик сбрасывается (поисковый запрос)
 */
export function useInfiniteList(totalCount: number, step = 10, resetKey?: string) {
  const [visibleCount, setVisibleCount] = useState(step);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVisibleCount(step);
  }, [resetKey, step]);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      const isNearBottom = scrollTop + clientHeight >= scrollHeight - 10;

      if (isNearBottom && visibleCount < totalCount) {
        setVisibleCount((prev) => Math.min(prev + step, totalCount));
      }
    };

    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, [visibleCount, totalCount, step]);

  const reset = useCallback(() => setVisibleCount(step), [step]);

  return { scrollRef, visibleCount, reset };
}
