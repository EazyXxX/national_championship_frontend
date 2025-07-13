export type EventCardProps = {
  event: {
    id: number;
    title: string;
    date: string;
    link: string;
    imageUrl: string;
    imageUrls?: string[];
    location: string;
    description?: string;
  };
};

export interface EventParticipant {
  id: string;
  name: string;
  isAdmin: boolean;
  avatar?: string;
} 