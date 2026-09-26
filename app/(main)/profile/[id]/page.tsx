import type { Metadata } from "next";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { UserProfile } from "@/widgets/UserProfile";
import { getPublicProfile, type PublicUserProfile } from "@/entities/user";
import { getUserAwards } from "@/entities/award";
import { getServerQueryClient, queryKeys } from "@/shared/lib/query";

type PageProps = { params: Promise<{ id: string }> };

/**
 * ISR: публичный профиль меняется редко, но должен обновляться.
 * revalidate = 60 — та же политика, что у каталога и страницы события.
 */
export const revalidate = 60;

/**
 * Публичная страница профиля — Server Component с prefetch'ем данных
 * ещё на сервере: профиль + публичный список наград (обе ручки `auth: false`).
 *
 * HTML первого ответа содержит контент; client-виджет `UserProfile`
 * гидрируется из деhydrated-кэша. Ошибка запроса
 * не роняет страницу: виджет сам показывает экран ошибки и умеет повторить
 * запрос на клиенте.
 */
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  let user: PublicUserProfile | null = null;
  try {
    user = await getPublicProfile(id);
  } catch {
    return { title: "Профиль" };
  }

  const name = user.name || "Участник";
  const title = `${name} — Национальный чемпионат`;
  const description = user.organization
    ? `${name} · ${user.organization}`
    : `Профиль участника ${name}`;

  const openGraph: Metadata["openGraph"] = { title, description };
  if (user.avatar) {
    openGraph.images = [{ url: user.avatar }];
  }

  return { title, description, openGraph };
}

export default async function UserProfileRoutePage({ params }: PageProps) {
  const { id } = await params;
  const queryClient = getServerQueryClient();

  const profile = await queryClient
    .prefetchQuery({
      queryKey: queryKeys.users.profile(id),
      queryFn: () => getPublicProfile(id),
    })
    .catch(() => null);

  // Награды префетчим только для существующего профиля: для несуществующего id
  // это гарантированный лишний запрос мимо. Данные в том же ключе, что и у
  // useUserAwards, — после гидрации секция «Награды» рисуется сразу.
  if (profile) {
    await queryClient
      .prefetchQuery({
        queryKey: queryKeys.users.awards(id),
        queryFn: () => getUserAwards(id),
      })
      .catch(() => {
        /* награды подгрузятся на клиенте */
      });
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <UserProfile />
    </HydrationBoundary>
  );
}
