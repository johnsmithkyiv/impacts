import { useEffect, useState } from 'react'
import ComparisonMap from './ComparisonMap'
import { EOR_MAP_URL, fetchKyivEvents, summariseEvents } from './eor'
import type { EorEvent, MapView, Period } from './types'

const INITIAL_PERIOD_A: Period = {
  label: 'Periode A',
  start: '2025-01-01',
  end: '2025-12-31',
}

const INITIAL_PERIOD_B: Period = {
  label: 'Periode B',
  start: '2026-01-01',
  end: '2026-12-31',
}

const INITIAL_VIEW: MapView = {
  latitude: 50.4501,
  longitude: 30.5234,
  zoom: 10,
  source: 'a',
}

type PeriodControlProps = {
  period: Period
  panel: 'a' | 'b'
  onChange: (period: Period) => void
}

function PeriodControl({ period, panel, onChange }: PeriodControlProps) {
  return (
    <fieldset className={`period-control period-control--${panel}`}>
      <legend>{period.label}</legend>
      <label>
        <span>Fra</span>
        <input
          type="date"
          value={period.start}
          max={period.end}
          onChange={(event) => onChange({ ...period, start: event.target.value })}
        />
      </label>
      <label>
        <span>Til</span>
        <input
          type="date"
          value={period.end}
          min={period.start}
          onChange={(event) => onChange({ ...period, end: event.target.value })}
        />
      </label>
    </fieldset>
  )
}

function formatNumber(number: number) {
  return new Intl.NumberFormat('nb-NO').format(number)
}

function formatRate(rate: number) {
  return new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 1 }).format(rate)
}

function dayCount(period: Period) {
  const start = Date.parse(`${period.start}T00:00:00.000Z`)
  const end = Date.parse(`${period.end}T00:00:00.000Z`)
  return Math.max(0, Math.round((end - start) / 86_400_000) + 1)
}

type ComparisonPanelProps = {
  panel: 'a' | 'b'
  period: Period
  events: EorEvent[]
  loading: boolean
  view: MapView
  onViewChange: (view: MapView) => void
}

function ComparisonPanel({ panel, period, events, loading, view, onViewChange }: ComparisonPanelProps) {
  const selectedDays = dayCount(period)
  const summary = summariseEvents(events, selectedDays)

  return (
    <article className={`comparison-panel comparison-panel--${panel}`}>
      <div className="panel-heading">
        <div>
          <p className="eyebrow">{period.label}</p>
          <h2>
            {period.start} <span>til</span> {period.end}
          </h2>
        </div>
        <div className="point-total" aria-label={`${summary.total} verifiserte kartpunkter`}>
          <strong>{loading ? '...' : formatNumber(summary.total)}</strong>
          <span>kartpunkter</span>
        </div>
      </div>

      <div className="panel-metrics">
        <div>
          <span>Eksplosjon</span>
          <strong>{loading ? '...' : formatNumber(summary.explosions)}</strong>
        </div>
        <div>
          <span>Sivil infrastruktur</span>
          <strong>{loading ? '...' : formatNumber(summary.infrastructureDamage)}</strong>
        </div>
        <div>
          <span>Per dag</span>
          <strong>{loading ? '...' : formatRate(summary.perDay)}</strong>
        </div>
      </div>

      <div className="map-frame">
        <ComparisonMap panel={panel} events={events} view={view} onViewChange={onViewChange} />
        {loading && <div className="map-loading">Henter verifiserte kartpunkter ...</div>}
        <div className="map-key" aria-label="Forklaring">
          <span><i className="key-dot key-dot--explosion" /> Eksplosjon</span>
          <span><i className="key-dot key-dot--damage" /> Infrastruktur</span>
        </div>
      </div>
    </article>
  )
}

export default function App() {
  const [periodA, setPeriodA] = useState(INITIAL_PERIOD_A)
  const [periodB, setPeriodB] = useState(INITIAL_PERIOD_B)
  const [eventsA, setEventsA] = useState<EorEvent[]>([])
  const [eventsB, setEventsB] = useState<EorEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState(INITIAL_VIEW)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setLoading(true)
    setError(null)

    Promise.all([fetchKyivEvents(periodA, controller.signal), fetchKyivEvents(periodB, controller.signal)])
      .then(([nextEventsA, nextEventsB]) => {
        if (active) {
          setEventsA(nextEventsA)
          setEventsB(nextEventsB)
        }
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === 'AbortError') {
          return
        }
        if (active) {
          setError(reason instanceof Error ? reason.message : 'Kunne ikke hente data fra EoR.')
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [periodA, periodB])

  const summaryA = summariseEvents(eventsA, dayCount(periodA))
  const summaryB = summariseEvents(eventsB, dayCount(periodB))
  const countDifference = summaryB.total - summaryA.total
  const rateDifference = summaryB.perDay - summaryA.perDay

  return (
    <main>
      <header className="masthead">
        <div className="masthead__topline">
          <p>Dokumenterte konsekvenser i Kyiv</p>
          <a href={EOR_MAP_URL} target="_blank" rel="noreferrer">
            Kilde: Eyes on Russia ↗
          </a>
        </div>
        <div className="masthead__title">
          <div>
            <p className="eyebrow">Sammenlign to perioder</p>
            <h1>Kyiv under angrep</h1>
          </div>
          <p className="masthead__intro">
            Verifiserte kartpunkter om eksplosjoner og skade på sivil infrastruktur, filtrert til
            byfeltet <strong>Kyiv</strong> i EoR-datagrunnlaget.
          </p>
        </div>
      </header>

      <section className="controls" aria-label="Velg perioder">
        <PeriodControl period={periodA} panel="a" onChange={setPeriodA} />
        <div className="versus" aria-hidden="true">mot</div>
        <PeriodControl period={periodB} panel="b" onChange={setPeriodB} />
        <div className="difference-card">
          <span>Forskjell B mot A</span>
          <strong className={countDifference > 0 ? 'increase' : countDifference < 0 ? 'decrease' : ''}>
            {loading ? '...' : <>{countDifference > 0 ? '+' : ''}{formatNumber(countDifference)}</>}
          </strong>
          <small>
            {loading ? 'Beregner forskjell' : <>{rateDifference > 0 ? '+' : ''}{formatRate(rateDifference)} kartpunkter/dag</>}
          </small>
        </div>
      </section>

      {error && (
        <section className="error-state" role="alert">
          <strong>Data kunne ikke lastes.</strong> {error}
        </section>
      )}

      <section className="comparison-grid" aria-label="Kart for to perioder">
        <ComparisonPanel
          panel="a"
          period={periodA}
          events={eventsA}
          loading={loading}
          view={view}
          onViewChange={setView}
        />
        <ComparisonPanel
          panel="b"
          period={periodB}
          events={eventsB}
          loading={loading}
          view={view}
          onViewChange={setView}
        />
      </section>

      <footer className="notes">
        <p>
          <strong>Les tallene riktig:</strong> Ett kartpunkt er en enkelt, verifisert datapost, ikke
          nødvendigvis ett unikt angrep. Samme hendelse kan forekomme i flere kategorier.
        </p>
        <p>
          Eyes on Russia publiserer et ikke-uttømmende utvalg av verifisert informasjon. Kartet kan
          oppdateres eller forsinkes av hensyn til sikkerhet og personvern.
        </p>
      </footer>
    </main>
  )
}
