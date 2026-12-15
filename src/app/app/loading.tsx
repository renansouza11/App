/**
 * Enquanto a tela carrega, o esqueleto mantém a forma do que vem: cartão
 * principal, atalhos e blocos. Nenhuma tela do produto fica em branco.
 */
export default function AppLoading() {
  return (
    <div className="space-y-8" aria-busy aria-label="Carregando">
      <div className="skeleton h-[108px] rounded-3xl" />

      <div className="flex gap-3">
        <div className="skeleton h-[320px] flex-1 rounded-[2rem]" />
        <div className="skeleton h-[320px] w-[68px] rounded-[2rem] sm:w-[78px]" />
      </div>

      <div className="flex gap-3 overflow-hidden">
        <div className="skeleton h-[132px] w-[196px] shrink-0 rounded-3xl" />
        <div className="skeleton h-[132px] w-[196px] shrink-0 rounded-3xl" />
        <div className="skeleton h-[132px] w-[196px] shrink-0 rounded-3xl" />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="skeleton h-[92px] rounded-3xl" />
        <div className="skeleton h-[92px] rounded-3xl" />
        <div className="skeleton h-[92px] rounded-3xl" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="skeleton h-44 rounded-3xl" />
        <div className="skeleton h-44 rounded-3xl" />
      </div>
    </div>
  )
}
