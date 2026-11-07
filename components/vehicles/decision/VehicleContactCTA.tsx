import VehicleLeadButton from '@/components/leads/VehicleLeadButton'
import { formatVehicleTitle } from '@/lib/domain/vehicles/formatters'
import type { Vehicle } from '@/lib/domain/vehicles/types'

export default function VehicleContactCTA({ vehicle }: { vehicle: Vehicle }) {
  return (
    <section className="bg-pitch py-14 text-sand md:py-16">
      <div className="mx-auto max-w-[1320px] px-5 md:px-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_360px] lg:items-center">
          <div>
            <span className="mb-4 block text-[11px] font-semibold uppercase tracking-[0.18em] text-sand/45">Следующий шаг</span>
            <h2 className="mb-4 text-3xl font-extrabold leading-tight tracking-tight md:text-4xl">
              Хотите посмотреть автомобиль вживую?
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-sand/60">
              Покажем {formatVehicleTitle(vehicle)}, расскажем о проверке и ответим на вопросы без обязательств.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <VehicleLeadButton vehicle={vehicle} className="bg-navy px-5 py-3.5 text-center text-sm font-bold text-sand transition-colors hover:bg-navy-light">
              Записаться на просмотр
            </VehicleLeadButton>
            <VehicleLeadButton vehicle={vehicle} className="border border-sand/20 px-5 py-3.5 text-center text-sm font-bold text-sand transition-colors hover:border-sand/45">
              Задать вопрос в Telegram
            </VehicleLeadButton>
          </div>
        </div>
      </div>
    </section>
  )
}
