"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/shared/ui/card";
import { Plus } from "lucide-react";
import { CreateEventModal } from "./CreateEventModal";

type CreateEventCardProps = {
  onCreated?: () => void;
};

export function CreateEventCard({ onCreated }: CreateEventCardProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <Card
        className="w-full sm:max-w-80 h-100 border border-[var(--card-border)] dark:border-border bg-gradient-to-b from-[var(--card-background)] to-[var(--gradient-card-background)] transition-shadow duration-200 shadow-[0px_2px_6px_rgba(0,0,0,0.08)] dark:shadow-[0px_2px_6px_rgba(255,255,255,0.06)] hover:shadow-[0px_4px_10px_rgba(0,0,0,0.15),_0px_8px_20px_rgba(0,0,0,0.1)] dark:hover:shadow-[0px_4px_10px_rgba(255,255,255,0.08),_0px_8px_20px_rgba(255,255,255,0.05)] cursor-pointer"
        onClick={() => setIsModalOpen(true)}
      >
        <CardHeader>
          <div className="relative w-full h-48 flex items-center justify-center bg-gray-50 dark:bg-gray-800 rounded-t-lg">
            <Plus className="w-16 h-16 text-gray-400 dark:text-gray-500" />
          </div>
        </CardHeader>
        <CardContent>
          <h3 className="text-xl font-semibold">Создать событие</h3>
          <p className="text-sm text-gray-500 mt-1">Добавьте новое событие к остальным</p>
        </CardContent>
      </Card>

      <CreateEventModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={onCreated}
      />
    </>
  );
}
