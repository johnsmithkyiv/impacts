import { useEffect, useState } from 'react'
import { fetchKyivEvents } from './eor'
import { groupEvents } from './events'
import { countEventsByWeek, periodForWeek, previousFullWeek } from './weeks'
import type { IsoWeek, WeekTotal } from './weeks'

const FIRST_WEEK: IsoWeek = { year: 2022, number: 1 }
const GRID_INTERVALS = 4

type WeekChartProps = {
  totals: WeekTotal[]
  selectedWeek: IsoWeek
}

function WeekChart({ totals, selectedWeek }: WeekChartProps) {
  const selectedIndex = totals.findIndex(({ year, number }) => year === selectedWeek.year && number === selectedWeek.number)
  const peak = Math.max(...totals.map(({ total }) => total))
  const step = Math.max(1, Math.ceil(peak / GRID_INTERVALS))
  const ceiling = step * GRID_INTERVALS
  const ticks = Array.from({ length: GRID_INTERVALS + 1 }, (_, index) => ceiling - index * step)
  const selected = totals[selectedIndex]

  return (
    <>
      <div className="weekly-chart" role="img" aria-label="Stolpediagram over antall registrerte hendelser i Kyiv per uke">
        <div className="weekly-chart__scale">
          {ticks.map((tick) => (
            <span key={tick} style={{ top: `${(ceiling - tick) / ceiling * 100}%` }}>{tick}</span>
          ))}
        </div>
        <svg className="weekly-chart__plot" viewBox={`0 0 ${totals.length} ${ceiling}`} preserveAspectRatio="none">
          {ticks.map((tick) => (
            <line
              key={tick}
              className="weekly-chart__gridline"
              x1="0"
              x2={totals.length}
              y1={ceiling - tick}
              y2={ceiling - tick}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {totals.map(({ year, number, total }, index) => (
            <g key={`${year}-${number}`} className={index === selectedIndex ? 'weekly-chart__selected' : undefined}>
              <title>{`Uke ${number}, ${year}: ${total} ${total === 1 ? 'hendelse' : 'hendelser'}`}</title>
              <rect className="weekly-chart__week" x={index} y="0" width="1" height={ceiling} />
              <rect className="weekly-chart__bar" x={index + 0.12} y={ceiling - total} width="0.76" height={total} />
            </g>
          ))}
        </svg>
        <div className="weekly-chart__years">
          {totals.map(({ year, number }, index) => number === 1 && (
            <span key={year} style={{ left: `${index / totals.length * 100}%` }}>{year}</span>
          ))}
        </div>
      </div>
      {selected && (
        <p className="weekly-chart__selection" aria-live="polite">
          Valgt uke: <strong>Uke {selected.number}, {selected.year}</strong> · {selected.total}{' '}
          {selected.total === 1 ? 'hendelse' : 'hendelser'}
        </p>
      )}
    </>
  )
}

export default function WeeklyHistory({ selectedWeek }: { selectedWeek: IsoWeek }) {
  const [totals, setTotals] = useState<WeekTotal[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const lastWeek = previousFullWeek()
    const period = {
      label: 'Ukehistorikk',
      start: periodForWeek(FIRST_WEEK).start,
      end: periodForWeek(lastWeek).end,
    }

    fetchKyivEvents(period, controller.signal)
      .then((records) => {
        if (!controller.signal.aborted) {
          setTotals(countEventsByWeek(groupEvents(records), FIRST_WEEK, lastWeek))
        }
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(reason instanceof Error ? reason.message : 'Kunne ikke hente data fra EoR.')
        }
      })

    return () => controller.abort()
  }, [])

  return (
    <section className="comparison-panel weekly-history" aria-labelledby="weekly-history-heading">
      <h2 id="weekly-history-heading">Hendelser per uke siden {FIRST_WEEK.year}</h2>
      <p>Fra uke 1 i {FIRST_WEEK.year} til og med siste hele uke. Uker uten registrerte hendelser vises som 0.</p>
      {!totals && !error && <p role="status">Henter ukeshistorikk ...</p>}
      {error && <p role="alert"><strong>Ukeshistorikken kunne ikke lastes.</strong> {error}</p>}
      {totals && totals.length > 0 && <WeekChart totals={totals} selectedWeek={selectedWeek} />}
    </section>
  )
}
