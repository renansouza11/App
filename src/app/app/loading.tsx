export default function AppLoading() {
  return (
    <div className="space-y-8" aria-busy aria-label="Carregando">
      <div className="skeleton h-56 rounded-3xl" />
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="skeleton h-32 rounded-2xl" />
        <div className="skeleton h-32 rounded-2xl" />
      </div>
      <div className="skeleton h-40 rounded-2xl" />
    </div>
  )
}
