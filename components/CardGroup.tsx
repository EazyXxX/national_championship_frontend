import { EventCard } from "./EventCard";

const events = [
  {
    id: 1,
    title: "Турнир по боксу",
    date: "10 апреля 2025",
    link: "/events/1",
    image: "/mock.jpg",
    address: "Спортивный комплекс, Москва, ул. Ленина, 45",
  },
  {
    id: 2,
    title: "Соревнования по дзюдо",
    date: "15 мая 2025",
    link: "/events/2",
    image: "/mock.jpg",
    address: "Дворец спорта, Санкт-Петербург, пр. Невский, 78",
  },
  {
    id: 3,
    title: "Чемпионат по MMA",
    date: "22 июня 2025",
    link: "/events/3",
    image: "/mock.jpg",
    address: "Арена MMA, Казань, ул. Победы, 10",
  },
  {
    id: 4,
    title: "Кубок по каратэ",
    date: "5 июля 2025",
    link: "/events/4",
    image: "/mock.jpg",
    address: "Спортивный зал, Екатеринбург, ул. Каратэ, 12",
  },
  {
    id: 5,
    title: "Соревнования по самбо",
    date: "10 августа 2025",
    link: "/events/5",
    image: "/mock.jpg",
    address: "Спортивный комплекс, Новосибирск, ул. Победы, 33",
  },
];

const CardGroup = () => {
  return (
    <div className="w-full place-items-center grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 xl:text-red-500 grid-cols-5-xl2 gap-8">
      {events.map((event) => (
        <EventCard key={event.id} event={event} />
      ))}
    </div>
  );
};

export default CardGroup;
