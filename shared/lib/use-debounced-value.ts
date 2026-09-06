import * as React from "react";

/**
 * Возвращает значение, отложенно обновляемое через `delay` мс
 * после последнего изменения `value`. Полезно для поиска.
 */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = React.useState(value);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(value);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
