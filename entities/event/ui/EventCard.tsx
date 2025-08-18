"use client";

import { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/shared/ui/card";
import Image from "next/image";
import Link from "next/link";
import { EventCardProps } from "../model/types";
import { formatDate } from "@/shared/lib/date/formatDate";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { DeleteEventModal } from "./DeleteEventModal";
import { EditEventModal } from "./EditEventModal";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { usePermissionsStore } from "@/entities/user/permissions/store/permissionsStore";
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

export const EventCard = ({ event }: EventCardProps) => {
  const { isAuth } = usePermissionsStore();
  const { data: meData } = useMe();
  const isAdmin = Boolean(meData?.me?.isAdmin);
  const [imgSrc, setImgSrc] = useState(() => {
    // Проверяем валидность URL при инициализации
    return isValidImageUrl(event.imageUrl) ? event.imageUrl : DEFAULT_IMAGE;
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);

  const handleImageError = () => {
    setImgSrc(DEFAULT_IMAGE);
    setIsLoading(false);
  };

  const handleEdit = () => {
    setIsEditModalOpen(true);
    setIsPopoverOpen(false);
  };

  const handleDelete = () => {
    setIsDeleteModalOpen(true);
    setIsPopoverOpen(false);
  };

  return (
    <>
      <Card className="relative w-full sm:max-w-80 h-100 border border-[var(--card-border)] dark:border-border bg-gradient-to-b from-[var(--card-background)] to-[var(--gradient-card-background)] transition-shadow duration-200 shadow-[0px_2px_6px_rgba(0,0,0,0.08)] dark:shadow-[0px_2px_6px_rgba(255,255,255,0.06)] hover:shadow-[0px_4px_10px_rgba(0,0,0,0.15),_0px_8px_20px_rgba(0,0,0,0.1)] dark:hover:shadow-[0px_4px_10px_rgba(255,255,255,0.08),_0px_8px_20px_rgba(255,255,255,0.05)] group">
        {isAuth && isAdmin ? <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className={`absolute top-0 right-0 p-1 cursor-pointer rounded-full ${isPopoverOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100"} transition-opacity duration-200 hover:opacity-70 hover:bg-transparent dark:hover:bg-transparent`}
            >
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-40 p-2">
            <div className="flex flex-col gap-1">
              <Button
                variant="ghost"
                className="justify-start gap-2"
                onClick={handleEdit}
              >
                <Pencil className="h-4 w-4" />
                Редактировать
              </Button>
              <Button
                variant="ghost"
                className="justify-start gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
                onClick={handleDelete}
              >
                <Trash2 className="h-4 w-4" />
                Удалить
              </Button>
            </div>
          </PopoverContent>
        </Popover> : null}
        <CardHeader>
          <div>
            <Link href={event.link} key={event.id}>
              <div className="relative w-full h-48">
                {isLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-100 dark:bg-gray-800">
                    <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                )}
                <Image
                  src={imgSrc}
                  alt={event.title}
                  width={400}
                  height={300}
                  className={`w-full h-48 object-cover rounded-t-lg transition-opacity duration-200 ${isLoading ? 'opacity-0' : 'opacity-100'}`}
                  onError={handleImageError}
                  onLoad={() => setIsLoading(false)}
                />
              </div>
            </Link>
          </div>
          <Link className="mt-6 w-fit" href={`/events/${event.link}`} key={event.id + 1}>
            <CardTitle>{event.title}</CardTitle>
          </Link>
        </CardHeader>
        <CardContent className="h-full">
          <p>{formatDate(event.date)}</p>
          <p className="text-sm text-gray-500 mt-1">{event.location}</p>
        </CardContent>
      </Card>

      <DeleteEventModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        eventId={event.id}
        eventName={event.title}
      />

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
          imageUrl: event.imageUrl
        }}
      />
    </>
  );
};
