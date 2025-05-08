"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/shared/ui/card";
import Image from "next/image";
import Link from "next/link";

interface EventCardProps {
  event: {
    id: number;
    title: string;
    date: string;
    link: string;
    image: string;
    address: string;
  };
}

export function EventCard({ event }: EventCardProps) {
  return (
    <Card className="w-full sm:max-w-80 h-100 border border-[var(--card-border)] dark:border-border bg-gradient-to-b from-[var(--card-background)] to-[var(--gradient-card-background)] transition-shadow duration-200 shadow-[0px_2px_6px_rgba(0,0,0,0.08)] dark:shadow-[0px_2px_6px_rgba(255,255,255,0.06)] hover:shadow-[0px_4px_10px_rgba(0,0,0,0.15),_0px_8px_20px_rgba(0,0,0,0.1)] dark:hover:shadow-[0px_4px_10px_rgba(255,255,255,0.08),_0px_8px_20px_rgba(255,255,255,0.05)]">
      <CardHeader>
        <Link href={event.link} key={event.id}>
          <Image
            src={event.image || "/pankr_logo.png"}
            alt={event.title}
            width={400}
            height={180}
            className="rounded-t-lg object-cover w-full h-[180px] transition-opacity duration-200 hover:opacity-80"
          />
        </Link>
        <Link className="mt-6 w-fit" href={event.link} key={event.id + 1}>
          <CardTitle>{event.title}</CardTitle>
        </Link>
      </CardHeader>
      <CardContent className="h-full">
        <p>{event.date}</p>
        <p className="text-sm text-gray-500">{event.address}</p>
      </CardContent>
    </Card >
  );
}
