export default function FightsIndexPage() {
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold sm:text-3xl">Бои</h1>
      <p className="text-sm text-muted-foreground">
        Список текущих боёв и ковры — в разделе{" "}
        <a
          href="../mats"
          className="font-medium text-[var(--main-blue)] underline-offset-2 hover:underline"
        >
          «Ковры»
        </a>
        . Здесь будут отображаться все бои соревнования.
      </p>
    </div>
  );
}
