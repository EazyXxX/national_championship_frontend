'use client'
import { GET_EVENT } from "@/entities/event/model/queries";
import { useQuery } from "@apollo/client";
import React from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import { formatDate } from "@/shared/lib/date/formatDate";

const Event = () => {
 const params = useParams();
 const id = params.id as string;

 const { data, loading, error } = useQuery(GET_EVENT, {
  variables: { eventId: id }
 });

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
     <p>Ошибка: {error.message}</p>
    </div>
   </div>
  );
 }

 const event = data?.event;

 if (!event) {
  return (
   <div className="min-h-screen flex items-center justify-center">
    <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
     <p>Событие не найдено</p>
    </div>
   </div>
  );
 }

 return (
  <div className="min-h-screen bg-[var(--background)] dark:bg-gray-900 py-12">
   <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div className="flex flex-col xl:flex-row gap-8">
     <div className="w-full xl:w-1/2 bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
      <div className="relative h-96 w-full">
       <Image
        src={'/mock.jpg'}
        alt={event.title}
        fill
        className="object-cover"
        priority
       />
      </div>

      <div className="p-8">
       <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-6">
        {event.title}
       </h1>

       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
         <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-200 mb-2">
          Дата и время
         </h2>
         <p className="text-gray-600 dark:text-gray-300">
          {formatDate(event.date)}
         </p>
        </div>

        <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
         <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-200 mb-2">
          Место проведения
         </h2>
         <p className="text-gray-600 dark:text-gray-300">
          {event.location}
         </p>
        </div>
       </div>

       <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400">
         <p>Создано: {formatDate(event.createdAt)}</p>
         {event.createdAt === event.updatedAt ? null : <p>Обновлено: {formatDate(event.updatedAt)}</p>}
        </div>
       </div>
      </div>
     </div>

     <div className="w-full xl:w-1/2 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
      <div className="prose dark:prose-invert max-w-none">
       <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
        Описание
       </h2>
       <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
        {event.description}
       </p>
      </div>
     </div>
    </div>
   </div>
  </div>
 );
}

export default Event;
