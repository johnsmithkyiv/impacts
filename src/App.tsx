import { useEffect, useState } from 'react'
import ComparisonMap, { EVENT_MARKER_COLOR } from './ComparisonMap'
import { EOR_MAP_URL, fetchKyivEvents } from './eor'
import { EVENT_GROUP_DISTANCE_METERS, groupEvents, summariseEvents } from './events'
import type { EventGroup, EventSummary, MapView, Period } from './types'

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
  groups: EventGroup[]
  summary: EventSummary
  loading: boolean
  view: MapView
  onViewChange: (view: MapView) => void
}

function ComparisonPanel({ panel, period, groups, summary, loading, view, onViewChange }: ComparisonPanelProps) {
  return (
    <article className={`comparison-panel comparison-panel--${panel}`}>
      <div className="panel-heading">
        <div>
          <p className="eyebrow">{period.label}</p>
          <h2>
            {period.start} <span>til</span> {period.end}
          </h2>
        </div>
        <div className="event-total">
          <strong>{loading ? '...' : formatNumber(summary.total)}</strong>
          <span>hendelser</span>
        </div>
      </div>

      <div className="panel-rate">
        <span>Hendelser per dag</span>
        <strong>{loading ? '...' : formatRate(summary.perDay)}</strong>
      </div>

      <div className="map-frame">
        <ComparisonMap panel={panel} groups={groups} view={view} onViewChange={onViewChange} />
        {loading && <div className="map-loading">Henter verifiserte kartpunkter ...</div>}
        <div className="map-key" role="group" aria-label="Kartforklaring">
          <span className="key-dot" style={{ backgroundColor: EVENT_MARKER_COLOR }} aria-hidden="true" />
          Hendelser
        </div>
      </div>
    </article>
  )
}

export default function App() {
  const [periodA, setPeriodA] = useState(INITIAL_PERIOD_A)
  const [periodB, setPeriodB] = useState(INITIAL_PERIOD_B)
  const [groups, setGroups] = useState<{ a: EventGroup[]; b: EventGroup[] }>({ a: [], b: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState(INITIAL_VIEW)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setLoading(true)
    setError(null)

    Promise.all([fetchKyivEvents(periodA, controller.signal), fetchKyivEvents(periodB, controller.signal)])
      .then(([recordsA, recordsB]) => {
        if (active) {
          setGroups({ a: groupEvents(recordsA), b: groupEvents(recordsB) })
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

  const summaryA = summariseEvents(groups.a, dayCount(periodA))
  const summaryB = summariseEvents(groups.b, dayCount(periodB))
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
            {loading ? 'Beregner forskjell' : <>{rateDifference > 0 ? '+' : ''}{formatRate(rateDifference)} hendelser/dag</>}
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
          groups={groups.a}
          summary={summaryA}
          loading={loading}
          view={view}
          onViewChange={setView}
        />
        <ComparisonPanel
          panel="b"
          period={periodB}
          groups={groups.b}
          summary={summaryB}
          loading={loading}
          view={view}
          onViewChange={setView}
        />
      </section>

      <footer className="notes">
        <p>
          <strong>Slik telles hendelser:</strong> Kartpunkter på samme dato (UTC) som kan kobles
          sammen i steg på inntil {EVENT_GROUP_DISTANCE_METERS} meter, teller som én hendelse.
          Tallet i prikken viser antall registreringer. En gruppe kan inneholde registreringer fra
          flere angrep.
        </p>
        <p>
          Eyes on Russia publiserer et ikke-uttømmende utvalg av verifisert informasjon. Kartet kan
          oppdateres eller forsinkes av hensyn til sikkerhet og personvern.
        </p>
      </footer>
    </main>
  )
}
