import type { ReactNode } from 'react'
import { EVENT_MARKER_COLOR } from './ComparisonMap'
import { EVENT_GROUP_DISTANCE_METERS } from './events'
import type { EventSummary, Period } from './types'

const NUMBER_FORMAT = new Intl.NumberFormat('nb-NO')
const RATE_FORMAT = new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 1 })

type PeriodControlProps = {
  period: Period
  panel?: 'a' | 'b'
  onChange: (period: Period) => void
}

export function PeriodControl({ period, panel, onChange }: PeriodControlProps) {
  return (
    <fieldset className={panel ? `period-control period-control--${panel}` : 'period-control'}>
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

type MapFrameProps = {
  loading: boolean
  error?: string | null
  children: ReactNode
}

export function MapFrame({ loading, error, children }: MapFrameProps) {
  return (
    <div className="map-frame">
      {children}
      {loading && <div className="map-loading">Henter verifiserte kartpunkter ...</div>}
      {error && <div className="map-error" role="alert">{error}</div>}
      <div className="map-key" role="group" aria-label="Kartforklaring">
        <span className="key-dot" style={{ backgroundColor: EVENT_MARKER_COLOR }} aria-hidden="true" />
        Hendelser
      </div>
    </div>
  )
}

type ComparisonPanelProps = MapFrameProps & {
  panel: 'a' | 'b'
  label: string
  heading: ReactNode
  summary: EventSummary | null
}

export function ComparisonPanel({ panel, label, heading, summary, loading, error, children }: ComparisonPanelProps) {
  const placeholder = loading ? '...' : '–'

  return (
    <article className={`comparison-panel comparison-panel--${panel}`}>
      <div className="panel-heading">
        <div>
          <p className="eyebrow">{label}</p>
          <h2>{heading}</h2>
        </div>
        <div className="event-total">
          <strong>{summary && !loading ? NUMBER_FORMAT.format(summary.total) : placeholder}</strong>
          <span>hendelser</span>
        </div>
      </div>

      <div className="panel-rate">
        <span>Hendelser per dag</span>
        <strong>{summary && !loading ? RATE_FORMAT.format(summary.perDay) : placeholder}</strong>
      </div>

      <MapFrame loading={loading} error={error}>{children}</MapFrame>
    </article>
  )
}

type DifferenceCardProps = {
  summaryA: EventSummary | null
  summaryB: EventSummary | null
  loading: boolean
}

export function DifferenceCard({ summaryA, summaryB, loading }: DifferenceCardProps) {
  const countDifference = summaryA && summaryB ? summaryB.total - summaryA.total : 0
  const rateDifference = summaryA && summaryB ? summaryB.perDay - summaryA.perDay : 0
  const available = summaryA && summaryB && !loading

  return (
    <div className="difference-card">
      <span>Forskjell B mot A</span>
      <strong className={countDifference > 0 ? 'increase' : countDifference < 0 ? 'decrease' : undefined}>
        {available ? `${countDifference > 0 ? '+' : ''}${NUMBER_FORMAT.format(countDifference)}` : loading ? '...' : '–'}
      </strong>
      <small>
        {available
          ? `${rateDifference > 0 ? '+' : ''}${RATE_FORMAT.format(rateDifference)} hendelser/dag`
          : loading ? 'Beregner forskjell' : 'Forskjell ikke tilgjengelig'}
      </small>
    </div>
  )
}

export function ComparisonNotes() {
  return (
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
  )
}
