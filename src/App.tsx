import { useEffect, useState } from 'react'
import ComparisonMap from './ComparisonMap'
import { ComparisonNotes, ComparisonPanel, DifferenceCard, PeriodControl } from './ComparisonLayout'
import { EOR_MAP_URL, fetchKyivEvents } from './eor'
import { groupEvents, summariseEvents } from './events'
import type { EventGroup, MapView, Period } from './types'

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

  const summaryA = summariseEvents(groups.a, periodA)
  const summaryB = summariseEvents(groups.b, periodB)

  return (
    <main>
      <header className="masthead">
        <div className="masthead__topline">
          <p>Dokumenterte konsekvenser i Kyiv</p>
          <nav className="masthead__links" aria-label="Sammenligning og kilde">
            <a href="compare/">Sammenlign byer</a>
            <a href="weekly/">Ukeoversikt</a>
            <a href={EOR_MAP_URL} target="_blank" rel="noreferrer">Kilde: Eyes on Russia ↗</a>
          </nav>
        </div>
        <div className="masthead__title">
          <div>
            <p className="eyebrow">Sammenlign to perioder</p>
            <h1>Kyiv</h1>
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
        <DifferenceCard summaryA={summaryA} summaryB={summaryB} loading={loading} />
      </section>

      {error && (
        <section className="error-state" role="alert">
          <strong>Data kunne ikke lastes.</strong> {error}
        </section>
      )}

      <section className="comparison-grid" aria-label="Kart for to perioder">
        <ComparisonPanel
          panel="a"
          label={periodA.label}
          heading={<>{periodA.start} <span>til</span> {periodA.end}</>}
          summary={summaryA}
          loading={loading}
        >
          <ComparisonMap groups={groups.a} syncedView={{ panel: 'a', view, onViewChange: setView }} />
        </ComparisonPanel>
        <ComparisonPanel
          panel="b"
          label={periodB.label}
          heading={<>{periodB.start} <span>til</span> {periodB.end}</>}
          summary={summaryB}
          loading={loading}
        >
          <ComparisonMap groups={groups.b} syncedView={{ panel: 'b', view, onViewChange: setView }} />
        </ComparisonPanel>
      </section>

      <ComparisonNotes />
    </main>
  )
}
