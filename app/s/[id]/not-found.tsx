export default function SharedMeetingNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-6 py-16">
      <h1 className="text-2xl font-medium text-foreground">Ссылка не найдена</h1>
      <p className="text-sm leading-6 text-muted-foreground">
        Этой публичной встречи нет или ссылка устарела
      </p>
    </div>
  )
}
