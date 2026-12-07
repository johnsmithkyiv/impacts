import { StrictMode, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import 'leaflet/dist/leaflet.css'
import './styles.css'
import { ComparisonNotes, MapFrame } from './ComparisonLayout'
import ComparisonMap from './ComparisonMap'
import { EventRecords, formatEventDate } from './EventDetails'
import { KYIV } from './cities'
import { EOR_MAP_URL, fetchKyivEvents } from './eor'
import { groupEvents } from './events'
import type { EventGroup } from './types'
import { periodForWeek, previousFullWeek, weeksInYear } from './weeks'
import type { IsoWeek } from './weeks'

type WeekEvents = {
  week: IsoWeek
  groups: EventGroup[]
  error: string | null
}

function Weekly() {
  const [week, setWeek] = useState(previousFullWeek)
  const [weekError, setWeekError] = useState<string | null>(null)
  const [result, setResult] = useState<WeekEvents | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchKyivEvents(periodForWeek(week), controller.signal)
      .then((records) => {
        if (!controller.signal.aborted) {
          const groups = groupEvents(records)
          groups.sort((a, b) => (b.timestamp ?? Number.MIN_SAFE_INTEGER) - (a.timestamp ?? Number.MIN_SAFE_INTEGER))
          setResult({ week, groups, error: null })
        }
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          const error = reason instanceof Error ? reason.message : 'Kunne ikke hente data fra EoR.'
          setResult({ week, groups: [], error })
        }
      })
    return () => controller.abort()
  }, [week])

  function showWeek(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const year = Number(form.get('year'))
    const number = Number(form.get('week'))
    const maxWeek = weeksInYear(year)

    if (number > maxWeek) {
      setWeekError(`${year} har bare ${maxWeek} uker.`)
      return
    }

    setWeekError(null)
    setWeek({ year, number })
  }

  const period = periodForWeek(week)
  const currentResult = result?.week === week ? result : null
  const groups = currentResult?.groups ?? []
  const error = currentResult?.error
  const loading = !currentResult

  return (
    <main>
      <header className="masthead">
        <div className="masthead__topline">
          <p>Dokumenterte konsekvenser i Kyiv</p>
          <nav className="masthead__links" aria-label="Sammenligning og kilde">
            <a href="../">Sammenlign perioder i Kyiv</a>
            <a href="../compare/">Sammenlign byer</a>
            <a href={EOR_MAP_URL} target="_blank" rel="noreferrer">Kilde: Eyes on Russia ↗</a>
          </nav>
        </div>
        <div className="masthead__title">
          <div>
            <p className="eyebrow">Kyiv uke for uke</p>
            <h1>Ukeoversikt</h1>
          </div>
          <p className="masthead__intro">
            Se verifiserte registreringer av eksplosjoner og skader på sivil infrastruktur i Kyiv.
            Ukene går fra mandag til søndag (UTC).
          </p>
        </div>
      </header>

      <form className="controls controls--weekly" aria-label="Velg uke" onSubmit={showWeek} onChange={() => setWeekError(null)}>
        <fieldset className="period-control">
          <legend>Velg uke</legend>
          <label>
            <span>År</span>
            <input name="year" type="number" min="1" max="9999" defaultValue={week.year} required />
          </label>
          <label>
            <span>Ukenummer</span>
            <input
              name="week"
              type="number"
              min="1"
              max="53"
              defaultValue={week.number}
              aria-invalid={Boolean(weekError)}
              aria-describedby={weekError ? 'week-error' : undefined}
              required
            />
          </label>
        </fieldset>
        <button type="submit">Vis uke</button>
        {weekError && <p id="week-error" className="week-error" role="alert">{weekError}</p>}
      </form>

      <section className="comparison-panel weekly-map" aria-label={`Kart for ${period.label}`}>
        <div className="panel-heading">
          <div>
            <p className="eyebrow">{period.label}</p>
            <h2>
              {formatEventDate(Date.parse(period.start))} <span>til</span> {formatEventDate(Date.parse(period.end))}
            </h2>
          </div>
        </div>
        <MapFrame loading={loading} error={error}>
          <ComparisonMap groups={groups} bounds={KYIV.bounds} />
        </MapFrame>
      </section>

      <section className="comparison-panel weekly-events" aria-labelledby="weekly-events-heading">
        <h2 id="weekly-events-heading">Hendelser denne uken</h2>
        {loading && <p>Henter hendelser ...</p>}
        {error && <p>Hendelseslista kunne ikke lastes.</p>}
        {currentResult && !error && (
          groups.length === 0 ? <p>Ingen registrerte hendelser denne uken.</p> : (
            <ol className="weekly-event-list">
              {groups.map((group) => (
                <li key={group.id}>
                  <h3>{formatEventDate(group.timestamp)}</h3>
                  <EventRecords records={group.records} />
                </li>
              ))}
            </ol>
          )
        )}
      </section>

      <ComparisonNotes />
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Weekly />
  </StrictMode>,
)
