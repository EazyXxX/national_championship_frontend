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
import { normalizeMediaUrl } from "@/shared/config/api";

const DEFAULT_IMAGE = "/pankr_mock.png";

const hasValidImageExtension = (path: string): boolean => {
  return /\.(jpg|jpeg|png|webp)(\?.*)?$/i.test(path);
};

const isValidImageUrl = (url: string): boolean => {
  if (url.startsWith("/")) {
    return hasValidImageExtension(url);
  }
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.protocol.startsWith("http") && hasValidImageExtension(parsedUrl.pathname);
  } catch {
    return false;
  }
};

export const EventCard = ({
  event,
  priority,
  onEventsChanged,
}: EventCardProps & { priority?: boolean; onEventsChanged?: () => void }) => {
  const { isAuth } = usePermissionsStore();
  const { data: meData } = useMe();
  const isAdmin = Boolean(meData?.me?.isAdmin);
  const [imgSrc, setImgSrc] = useState(() => {
    const normalized = normalizeMediaUrl(event.imageUrl);
    return normalized && isValidImageUrl(normalized) ? normalized : DEFAULT_IMAGE;
  });
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);

  const handleImageError = () => {
    setImgSrc(DEFAULT_IMAGE);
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
          <div suppressHydrationWarning>
            <Link href={event.link} key={event.id} suppressHydrationWarning>
              <div 
                className="relative w-full overflow-hidden rounded-t-lg bg-gray-100 dark:bg-gray-800" 
                style={{ height: '192px' }}
                suppressHydrationWarning
              >
                <Image
                  src={imgSrc}
                  alt={event.title}
                  fill
                  className="object-cover transition-opacity duration-200"
                  onError={handleImageError}
                  priority={priority}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
                  loading={priority ? "eager" : "lazy"}
                />
              </div>
            </Link>
          </div>
          <Link className="mt-6 w-fit" href={event.link} key={event.id + 1} suppressHydrationWarning>
            <CardTitle suppressHydrationWarning>{event.title}</CardTitle>
          </Link>
        </CardHeader>
        <CardContent className="h-full">
          <p suppressHydrationWarning>{formatDate(event.date)}</p>
          <p className="text-sm text-gray-500 mt-1" suppressHydrationWarning>{event.location}</p>
        </CardContent>
      </Card>

      <DeleteEventModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        eventId={event.id}
        eventName={event.title}
        onSuccess={onEventsChanged}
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
          imageUrl: event.imageUrl,
          imageUrls: event.imageUrls,
        }}
        onSuccess={onEventsChanged}
      />
    </>
  );
};
