'use client'
import { GET_EVENT, GET_EVENT_PARTICIPANTS, GET_EVENT_REGISTRATIONS_BY_EVENT } from "@/entities/event/model/queries";
import { REGISTER_FOR_EVENT, UNREGISTER_FROM_EVENT, UPDATE_EVENT_REGISTRATION } from "@/entities/event/model/mutations";
import { EventParticipant } from "@/entities/event/model/types";
import { useQuery, useMutation } from "@apollo/client";
import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { formatDate } from "@/shared/lib/date/formatDate";
import { Button } from "@/shared/ui/button";
import { toast } from "sonner";
import { usePermissionsStore } from "@/entities/user/permissions/store/permissionsStore";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { EditEventModal } from "@/entities/event/ui/EditEventModal";
import { useMe } from "@/shared/hooks/useMe";

const DEFAULT_IMAGE = "/pankr_mock.png";

const isValidImageUrl = (url: string): boolean => {
   try {
      const parsedUrl = new URL(url);
      return parsedUrl.protocol.startsWith('http') &&
         (parsedUrl.pathname.endsWith('.jpg') ||
            parsedUrl.pathname.endsWith('.jpeg') ||
            parsedUrl.pathname.endsWith('.png') ||
            parsedUrl.pathname.endsWith('.webp'));
   } catch {
      return false;
   }
};

const Event = () => {
   const params = useParams();
   const id = params?.id as string;
   const [isModalOpen, setIsModalOpen] = useState(false);
   const [isUnregisterModalOpen, setIsUnregisterModalOpen] = useState(false);
   const [isImageModalOpen, setIsImageModalOpen] = useState(false);
   const [currentImageIndex, setCurrentImageIndex] = useState(0);
   const [modalImageIndex, setModalImageIndex] = useState<number | null>(null);
   const [isEditModalOpen, setIsEditModalOpen] = useState(false);
   const [paymentToastShown, setPaymentToastShown] = useState(false);

   const { data: eventData, loading: eventLoading, error: eventError } = useQuery(GET_EVENT, {
      variables: { eventId: id }
   });

   const { data: participantsData, loading: participantsLoading, refetch: refetchParticipants } = useQuery(GET_EVENT_PARTICIPANTS, {
      variables: { eventId: id }
   });

   const { data: eventRegistrationsData, loading: eventRegistrationsLoading } = useQuery(GET_EVENT_REGISTRATIONS_BY_EVENT, {
      variables: { eventId: id },
      skip: !id,
   });

   const { data: meData } = useMe();

   const { isAuth } = usePermissionsStore();
   const isAdmin = Boolean(meData?.me?.isAdmin);
   const isSuperAdmin = Boolean(meData?.me?.isSuperAdmin);
   const canAdmin = isAdmin || isSuperAdmin;

   // Получаем все изображения события (нужно для hasMultipleImages)
   const event = eventData?.event;
   const getEventImages = () => {
      const imgs = event?.imageUrls || [];
      const validImgs = imgs.filter(isValidImageUrl);
      if (validImgs.length > 0) {
         return validImgs;
      }
      const mainImage = event?.imageUrl;
      if (mainImage && isValidImageUrl(mainImage)) {
         return [mainImage];
      }
      return [DEFAULT_IMAGE];
   };
   const eventImages = getEventImages();
   const hasMultipleImages = eventImages.length > 1;

   const nextImage = () => {
      setCurrentImageIndex(prev =>
         prev === eventImages.length - 1 ? 0 : prev + 1
      );
   };

   const prevImage = () => {
      setCurrentImageIndex(prev =>
         prev === 0 ? eventImages.length - 1 : prev - 1
      );
   };

   const [registerForEvent] = useMutation(REGISTER_FOR_EVENT, {
      onCompleted: () => {
         setIsModalOpen(false);
         refetchParticipants();
         toast("Успешно! ✅", { description: "Вы зарегистрированы на событие." });
      },
      onError: (error) => {
         toast("Ошибка", { description: error.message || "Не удалось зарегистрироваться на событие." });
         console.error('Registration error:', error);
      }
   });

   const [unregisterFromEvent] = useMutation(UNREGISTER_FROM_EVENT, {
      onCompleted: () => {
         setIsUnregisterModalOpen(false);
         refetchParticipants();
         toast("Успешно! ✅", { description: "Регистрация на событие отменена." });
      },
      onError: (error) => {
         toast("Ошибка", { description: error.message || "Не удалось отменить регистрацию на событие." });
         console.error('Unregistration error:', error);
      }
   });


   // useEffect должен быть до любого return!
   useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
         if (e.key === 'Escape') {
            setIsImageModalOpen(false);
            setModalImageIndex(null);
         } else if (isImageModalOpen && hasMultipleImages) {
            if (modalImageIndex !== null) {
               if (e.key === 'ArrowLeft') {
                  setModalImageIndex(modalImageIndex === 0 ? eventImages.length - 1 : modalImageIndex - 1);
               } else if (e.key === 'ArrowRight') {
                  setModalImageIndex(modalImageIndex === eventImages.length - 1 ? 0 : modalImageIndex + 1);
               }
            }
         }
      };

      if (isImageModalOpen) {
         document.addEventListener('keydown', handleKeyDown);
         return () => document.removeEventListener('keydown', handleKeyDown);
      }
   }, [isImageModalOpen, hasMultipleImages, modalImageIndex, eventImages.length]);

   // Вычисляем значения для проверки оплаты (до return'ов)
   const currentUserId = meData?.me?.id;
   const participants = participantsData?.eventParticipants || [];
   const isRegistered = participants.some((participant: EventParticipant) => participant.id === currentUserId);

   // Находим EventRegistration текущего пользователя
   const userEventRegistration = eventRegistrationsData?.eventRegistrationsByEvent?.find(
      (reg: any) => reg.user.id === currentUserId
   );

   // Показываем кнопку оплаты, если пользователь зарегистрирован и регистрация не оплачена
   const needsPayment = Boolean(
      isRegistered &&
      userEventRegistration &&
      !userEventRegistration.isPaid &&
      !eventRegistrationsLoading
   );

   // Показываем тоаст при загрузке, если нужна оплата (только один раз)
   useEffect(() => {
      if (isRegistered && needsPayment && userEventRegistration && !paymentToastShown) {
         toast("Оплатите регистрацию на событие", {
            description: "Для участия в соревновании необходимо оплатить регистрацию.",
            duration: 5000,
         });
         setPaymentToastShown(true);
      }
   }, [isRegistered, needsPayment, userEventRegistration, paymentToastShown]);

   if (eventLoading || participantsLoading) {
      return (
         <div className="min-h-screen flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
         </div>
      );
   }

   if (eventError) {
      return (
         <div className="min-h-screen flex items-center justify-center">
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
               <p>Ошибка: {eventError.message}</p>
            </div>
         </div>
      );
   }

   if (!event) {
      return (
         <div className="min-h-screen flex items-center justify-center">
            <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
               <p>Событие не найдено</p>
            </div>
         </div>
      );
   }

   const handleModalClick = (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) {
         setIsModalOpen(false);
      }
   };

   const handleUnregisterModalClick = (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) {
         setIsUnregisterModalOpen(false);
      }
   };

   const handleImageModalClick = (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) {
         setIsImageModalOpen(false);
      }
   };

   const handlePayRegistration = () => {
      toast("Оплата в разработке", {
         description: "Функционал оплаты будет доступен в ближайшее время.",
         duration: 3000,
      });
   };

   const currentImageUrl = eventImages[currentImageIndex];

   return (
      <div className="min-h-screen py-12">
         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {isAuth && canAdmin && <div className="mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 mb-8">
               <div className="flex justify-center">
                  <Link href={`/admin/${id}`}>
                     <Button
                        onClick={() => toast("В разработке")}
                        variant="outline"
                     >
                        Администрировать событие ⚖️
                     </Button>
                  </Link>
               </div>
            </div>}
            {isAuth && canAdmin && (
               <div className="mb-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
                  <div className="flex justify-center gap-4">
                     <Button
                        onClick={() => setIsEditModalOpen(true)}
                        variant="outline"
                     >
                        Редактировать событие
                     </Button>
                  </div>
               </div>
            )}
            <div className="flex flex-col xl:flex-row gap-8">
               <div className="max-h-[900px] w-full xl:w-1/2 bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
                  <div
                     className={`relative h-96 w-full group ${currentImageUrl !== DEFAULT_IMAGE ? 'cursor-pointer' : ''}`}
                     onClick={() => {
                        if (currentImageUrl !== DEFAULT_IMAGE) {
                           setIsImageModalOpen(true);
                           setModalImageIndex(currentImageIndex);
                        }
                     }}
                  >
                     <Image
                        src={currentImageUrl}
                        alt={event.title}
                        fill
                        className={`object-cover transition-opacity ${currentImageUrl !== DEFAULT_IMAGE ? 'group-hover:opacity-90' : ''}`}
                        priority
                        onError={() => {
                           // подменяем текущую картинку на мок
                           if (currentImageUrl !== DEFAULT_IMAGE) {
                              setCurrentImageIndex(0);
                           }
                        }}
                     />

                     {/* Навигационные кнопки для карусели */}
                     {hasMultipleImages && (
                        <>
                           <button
                              onClick={(e) => {
                                 e.stopPropagation();
                                 prevImage();
                              }}
                              className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-colors z-10 cursor-pointer"
                           >
                              <ChevronLeft className="w-5 h-5" />
                           </button>
                           <button
                              onClick={(e) => {
                                 e.stopPropagation();
                                 nextImage();
                              }}
                              className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-colors z-10 cursor-pointer"
                           >
                              <ChevronRight className="w-5 h-5" />
                           </button>
                        </>
                     )}

                     {currentImageUrl !== DEFAULT_IMAGE && (
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-200 flex items-center justify-center">
                           <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-white text-sm font-medium bg-black/50 px-3 py-1 rounded">
                              Нажмите для увеличения
                           </div>
                        </div>
                     )}
                  </div>

                  {/* Индикаторы карусели */}
                  {hasMultipleImages && (
                     <div className="flex justify-center py-4 space-x-2">
                        {eventImages.map((_: string, index: number) => (
                           <button
                              key={index}
                              onClick={() => setCurrentImageIndex(index)}
                              className={`w-3 h-3 rounded-full transition-colors cursor-pointer ${index === currentImageIndex
                                 ? 'bg-blue-500'
                                 : 'bg-gray-300 dark:bg-gray-600'
                                 }`}
                           />
                        ))}
                     </div>
                  )}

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

               <div className="max-h-[900px] w-full xl:w-1/2 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 overflow-auto">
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

            {isAuth && <div className="mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
               <div className="flex justify-center gap-4">
                  {isRegistered ? (
                     <>
                        {needsPayment && (
                           <Button
                              onClick={handlePayRegistration}
                              variant="default"
                              className="bg-green-600 hover:bg-green-700"
                           >
                              Оплатить регистрацию
                           </Button>
                        )}
                        <Button
                           onClick={() => setIsUnregisterModalOpen(true)}
                           variant="destructive"
                        >
                           Отозвать регистрацию
                        </Button>
                     </>
                  ) : (
                     <Button
                        onClick={() => setIsModalOpen(true)}
                        variant="default"
                     >
                        Зарегистрироваться на событие
                     </Button>
                  )}
               </div>
            </div>}

            <div className="mt-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
               {participants.length > 0 && (
                  <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-6 flex justify-between items-center">
                     <span>Зарегистрированные участники:</span>
                     <span className="text-lg font-normal text-gray-600 dark:text-gray-400">{participants.length}</span>
                  </h2>
               )}
               <div className="space-y-4">
                  {participants.map((participant: EventParticipant) => (
                     <Link
                        key={participant.id}
                        href={`/profile/${participant.id}`}
                        className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors cursor-pointer"
                     >
                        <div className="relative w-12 h-12 rounded-full overflow-hidden">
                           <Image
                              src={participant.avatar || '/pankr_mock.png'}
                              alt={participant.name}
                              fill
                              className="object-cover"
                           />
                        </div>
                        <div className="flex-1">
                           <h3 className="font-medium text-gray-900 dark:text-white">
                              {participant.name}
                           </h3>
                        </div>
                     </Link>
                  ))}
                  {participants.length === 0 && (
                     <p className="text-gray-500 dark:text-gray-400 text-center py-4">
                        Пока нет зарегистрированных участников
                     </p>
                  )}
               </div>
            </div>
         </div>

         {isModalOpen && (
            <div
               className="fixed inset-0 bg-[var(--background)]/80 backdrop-blur-sm flex items-center justify-center z-50"
               onClick={handleModalClick}
            >
               <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-6 max-w-md w-full mx-4">
                  <div className="flex flex-col gap-4">
                     <h3 className="text-xl font-semibold text-[var(--foreground)]">
                        Подтверждение регистрации
                     </h3>
                     <p className="text-[var(--muted-foreground)]">
                        Вы уверены, что хотите зарегистрироваться на событие "{event.title}"?
                     </p>
                     <div className="flex justify-end gap-3 mt-2">
                        <Button
                           onClick={() => setIsModalOpen(false)}
                           variant="outline"
                        >
                           Отмена
                        </Button>
                        <Button
                           onClick={() => {
                              registerForEvent({
                                 variables: {
                                    eventId: id
                                 }
                              });
                           }}
                           variant="default"
                        >
                           Подтвердить
                        </Button>
                     </div>
                  </div>
               </div>
            </div>
         )}

         {isUnregisterModalOpen && (
            <div
               className="fixed inset-0 bg-[var(--background)]/80 backdrop-blur-sm flex items-center justify-center z-50"
               onClick={handleUnregisterModalClick}
            >
               <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-6 max-w-md w-full mx-4">
                  <div className="flex flex-col gap-4">
                     <h3 className="text-xl font-semibold text-[var(--foreground)]">
                        Подтверждение отмены регистрации
                     </h3>
                     <p className="text-[var(--muted-foreground)]">
                        Вы уверены, что хотите отменить регистрацию на событие "{event.title}"?
                     </p>
                     <div className="flex justify-end gap-3 mt-2">
                        <Button
                           onClick={() => setIsUnregisterModalOpen(false)}
                           variant="outline"
                        >
                           Отмена
                        </Button>
                        <Button
                           onClick={() => {
                              unregisterFromEvent({
                                 variables: {
                                    eventId: id
                                 }
                              });
                           }}
                           variant="destructive"
                        >
                           Подтвердить
                        </Button>
                     </div>
                  </div>
               </div>
            </div>
         )}

         {isImageModalOpen && (
            <div
               className="fixed inset-0 bg-white/90 dark:bg-black/90 backdrop-blur-sm flex items-center justify-center z-50 p-4"
               onClick={handleImageModalClick}
            >
               <div className="relative flex items-center justify-center w-auto h-auto max-w-[95vw] max-h-[95vh] group">
                  <button
                     onClick={(e) => {
                        e.stopPropagation();
                        setIsImageModalOpen(false);
                        setModalImageIndex(null);
                     }}
                     className="fixed top-6 right-8 z-[100] bg-black/70 hover:bg-black/90 text-white rounded-full p-2 transition-all duration-200 hover:opacity-80 cursor-pointer"
                  >
                     <X className="h-5 w-5" />
                  </button>

                  {/* Навигационные кнопки для полноэкранного просмотра */}
                  {hasMultipleImages && (
                     <>
                        <button
                           onClick={(e) => {
                              e.stopPropagation();
                              if (modalImageIndex !== null) {
                                 setModalImageIndex(modalImageIndex === 0 ? eventImages.length - 1 : modalImageIndex - 1);
                              }
                           }}
                           className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/70 hover:bg-black/90 text-white rounded-full p-3 transition-colors z-10 cursor-pointer opacity-0 group-hover:opacity-100 hover:opacity-100 transition-opacity"
                        >
                           <ChevronLeft className="w-6 h-6" />
                        </button>
                        <button
                           onClick={(e) => {
                              e.stopPropagation();
                              if (modalImageIndex !== null) {
                                 setModalImageIndex(modalImageIndex === eventImages.length - 1 ? 0 : modalImageIndex + 1);
                              }
                           }}
                           className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/70 hover:bg-black/90 text-white rounded-full p-3 transition-colors z-10 cursor-pointer opacity-0 group-hover:opacity-100 hover:opacity-100 transition-opacity"
                        >
                           <ChevronRight className="w-6 h-6" />
                        </button>
                     </>
                  )}

                  <Image
                     src={eventImages[modalImageIndex ?? 0]}
                     alt={event.title}
                     width={1200}
                     height={800}
                     className="max-w-full max-h-[90vh] object-contain rounded-lg cursor-default bg-white/70 dark:bg-gray-800/20"
                     priority
                     onClick={(e) => e.stopPropagation()}
                  />

                  {/* Индикаторы для полноэкранного просмотра */}
                  {hasMultipleImages && (
                     <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex space-x-2">
                        {eventImages.map((_: string, index: number) => (
                           <button
                              key={index}
                              onClick={(e) => {
                                 e.stopPropagation();
                                 setModalImageIndex(index);
                              }}
                              className={`w-3 h-3 rounded-full transition-colors cursor-pointer ${index === (modalImageIndex ?? 0)
                                 ? 'bg-white'
                                 : 'bg-white/50'
                                 }`}
                           />
                        ))}
                     </div>
                  )}
               </div>
            </div>
         )}
         <EditEventModal
            isOpen={isEditModalOpen}
            onClose={() => setIsEditModalOpen(false)}
            eventId={event.id}
            eventName={event.title}
            initialData={{
               title: event.title,
               description: event.description || "",
               date: new Date(event.date).toISOString().slice(0, 16),
               location: event.location,
               imageUrl: event.imageUrl,
               imageUrls: event.imageUrls || []
            }}
         />
      </div>
   );
}

export default Event;
