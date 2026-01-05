'use client'

import { GET_MY_JUDGE_EVENTS } from "@/entities/event/model/queries";
import { useQuery } from "@apollo/client";
import { EventCard } from "@/entities/event/ui/EventCard";
import { useMe } from "@/shared/hooks/useMe";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export type Event = {
 id: string;
 title: string;
 date: string;
 imageUrl: string | null;
 imageUrls?: string[] | null;
 location: string;
 description?: string;
};

const AdminPage = () => {
 const { data: meData, loading: meLoading } = useMe();
 const router = useRouter();

 const isJudge = Boolean(meData?.me?.isJudge);
 const isAuth = Boolean(meData?.me);

 // Проверяем доступ только для судей (после загрузки данных)
 useEffect(() => {
  if (!meLoading && (!isAuth || !isJudge)) {
   router.push('/');
  }
 }, [meLoading, isAuth, isJudge, router]);

 const { data, loading, error } = useQuery(GET_MY_JUDGE_EVENTS, {
  fetchPolicy: "cache-and-network",
  nextFetchPolicy: "cache-first",
  ssr: false,
  skip: meLoading || !isAuth || !isJudge, // Пропускаем запрос, пока загружаются данные или пользователь не судья
 });

 // Показываем загрузку, пока проверяются права
 if (meLoading) {
  return (
   <div className="min-h-screen flex items-center justify-center">
    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
   </div>
  );
 }

 // Если данные загрузились и пользователь не судья, показываем сообщение (редирект произойдет через useEffect)
 if (!isAuth || !isJudge) {
  return (
   <div className="min-h-screen flex items-center justify-center">
    <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
     <p>Доступ запрещен. Требуются права судьи.</p>
    </div>
   </div>
  );
 }

 if (loading) {
  return (
   <div className="min-h-screen flex items-center justify-center">
    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
   </div>
  );
 }

 if (error) {
  return (
   <div className="min-h-screen flex items-center justify-center">
    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
     <p>Ошибка при загрузке событий: {error.message}</p>
    </div>
   </div>
  );
 }

 const events: Event[] = data?.myJudgeEvents || [];

 const getImageUrl = (url: string | null) => {
  if (!url) return "/pankr_mock.png";

  if (url.startsWith('http://') || url.startsWith('https://')) {
   return url;
  }

  return url.startsWith('/') ? url : `/${url}`;
 };

 return (
  <main className="p-10" suppressHydrationWarning>
   <h1 className="text-3xl font-bold mb-8">Административная панель судьи</h1>
   {events.length === 0 ? (
    <div className="bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded">
     <p>На данный момент вы не назначены судьей ни на одно соревнование.</p>
    </div>
   ) : (
    <>
     <p className="text-gray-600 mb-6">
      Вы назначены судьей на {events.length} {events.length === 1 ? 'соревнование' : 'соревнований'}:
     </p>
     <div className="w-full place-items-center grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-8" suppressHydrationWarning>
      {events.map((event: Event, index: number) => (
       <EventCard
        key={event.id}
        event={{
         ...event,
         imageUrls: event.imageUrls || [],
         imageUrl: getImageUrl(event.imageUrl),
         link: `/events/${event.id}`,
         title: (event.title[0].toUpperCase() + event.title.slice(1).toLowerCase()).trim()
        }}
        priority={index === 0}
       />
      ))}
     </div>
    </>
   )}
  </main>
 );
};

export default AdminPage;

