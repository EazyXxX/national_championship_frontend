export type EventCardProps = {
  event: {
    id: number;
    title: string;
    date: string;
    link: string;
    imageUrl: string;
    location: string;
    description?: string;
  };
}; 