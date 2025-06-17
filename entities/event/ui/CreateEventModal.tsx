"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { useMutation } from "@apollo/client";
import { CREATE_EVENT } from "../model/mutations";
import { GET_ALL_EVENTS } from "../model/queries";

type Event = {
  id: number;
  title: string;
  date: string;
  imageUrl: string;
  location: string;
  description: string;
};

type EventsData = {
  events: Event[];
};

type CreateEventModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

export function CreateEventModal({ isOpen, onClose }: CreateEventModalProps) {
  const [formData, setFormData] = useState({
    title: "",
    date: "",
    location: "",
    imageUrl: "",
    description: ""
  });

  const [createEvent, { loading }] = useMutation(CREATE_EVENT, {
    onCompleted: () => {
      onClose();
      setFormData({
        title: "",
        date: "",
        location: "",
        imageUrl: "",
        description: ""
      });
    },
    update: (cache, { data: { createEvent } }) => {
      const existingEvents = cache.readQuery<EventsData>({ query: GET_ALL_EVENTS });
      if (existingEvents) {
        cache.writeQuery<EventsData>({
          query: GET_ALL_EVENTS,
          data: {
            events: [...existingEvents.events, createEvent]
          }
        });
      }
    }
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Преобразуем дату в формат ISO
      const formattedDate = new Date(formData.date).toISOString();

      await createEvent({
        variables: {
          title: formData.title,
          description: formData.description,
          date: formattedDate,
          location: formData.location,
          imageUrl: formData.imageUrl || null
        }
      });
    } catch (error) {
      console.error('Error creating event:', error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Создать новое событие</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Название</Label>
            <Input
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="date">Дата</Label>
            <Input
              id="date"
              name="date"
              type="datetime-local"
              value={formData.date}
              onChange={handleChange}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">Место проведения</Label>
            <Input
              id="location"
              name="location"
              value={formData.location}
              onChange={handleChange}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="imageUrl">URL изображения</Label>
            <Input
              id="imageUrl"
              name="imageUrl"
              value={formData.imageUrl}
              onChange={handleChange}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Описание</Label>
            <Textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={4}
            />
          </div>

          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Отмена
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Создание..." : "Создать"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
