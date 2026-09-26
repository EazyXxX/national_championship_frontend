import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

/**
 * On-demand ревалидация ISR-страниц после мутаций событий (обложка, текст,
 * создание/архив). Без неё правка видна на / только через 60 с (revalidate).
 *
 * Защита: route требует кастомный заголовок `x-requested-with`. Кросс-сайтовый
 * запрос не может проставить кастомный заголовок без CORS-одобрения (preflight),
 * а CORS здесь никто не разрешает — посторонние сайты не смогут дёргать ревалидацию.
 */
export async function POST(request: Request) {
  if (request.headers.get("x-requested-with") !== "nc-frontend") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  revalidatePath("/", "layout");
  return NextResponse.json({ revalidated: true, now: Date.now() });
}
