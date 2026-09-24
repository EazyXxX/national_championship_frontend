"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Soft navigations can keep the previous scroll offset — reset to top on route change.
 *
 * Сброс всегда выполняется на смене маршрута: переходная шторка (navigation-veil)
 * держится до готовности экрана-получателя, поэтому кадры сброса и последующего
 * восстановления позиции браузером при возврате «назад» пользователь не видит —
 * всё происходит под шторкой. Убирать сброс во время удержания шторки нельзя:
 * тогда новый экран (например, пульт боя) после снятия шторки мог бы оказаться
 * проскролленным до старой позиции списка.
 */
export function ScrollToTop() {
  const pathname = usePathname();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);

  return null;
}
