import { Loader } from "@/shared/ui/loader";

export default function Loading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Loader size="lg" label="Загрузка..." />
    </div>
  );
}
