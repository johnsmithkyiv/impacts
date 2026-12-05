import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import 'leaflet/dist/leaflet.css'
import './styles.css'
import { CITIES } from './cities'
import type { City } from './cities'
import ComparisonMap from './ComparisonMap'
import { ComparisonNotes, ComparisonPanel, DifferenceCard, PeriodControl } from './ComparisonLayout'
import { EOR_MAP_URL, fetchCityEvents } from './eor'
import { groupEvents, summariseEvents } from './events'
import type { EventGroup, Period } from './types'

const INITIAL_PERIOD: Period = {
  label: 'Felles tidsperiode',
  start: '2025-01-01',
  end: '2025-12-31',
}

type CityEvents = {
  city: City
  period: Period
  groups: EventGroup[]
  error: string | null
}

function useCityEvents(city: City, period: Period) {
  const [result, setResult] = useState<CityEvents | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchCityEvents(city, period, controller.signal)
      .then((records) => {
        if (!controller.signal.aborted) {
          setResult({ city, period, groups: groupEvents(records), error: null })
        }
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) {
          const error = reason instanceof Error ? reason.message : 'Kunne ikke hente data fra EoR.'
          setResult({ city, period, groups: [], error })
        }
      })
    return () => controller.abort()
  }, [city, period])

  return result?.city === city && result.period === period ? result : null
}

type CityControlProps = {
  panel: 'a' | 'b'
  city: City
  onChange: (city: City) => void
}

function CityControl({ panel, city, onChange }: CityControlProps) {
  return (
    <label className={`city-control city-control--${panel}`}>
      <span>By {panel.toUpperCase()}</span>
      <select
        value={city.name}
        onChange={(event) => {
          const selected = CITIES.find(({ name }) => name === event.target.value)
          if (selected) onChange(selected)
        }}
      >
        {CITIES.map(({ name }) => <option key={name} value={name}>{name}</option>)}
      </select>
    </label>
  )
}

function CityComparison() {
  const [period, setPeriod] = useState(INITIAL_PERIOD)
  const [cityA, setCityA] = useState(CITIES[0])
  const [cityB, setCityB] = useState(CITIES[1])
  const resultA = useCityEvents(cityA, period)
  const resultB = useCityEvents(cityB, period)
  const summaryA = resultA && !resultA.error ? summariseEvents(resultA.groups, period) : null
  const summaryB = resultB && !resultB.error ? summariseEvents(resultB.groups, period) : null

  return (
    <main>
      <header className="masthead">
        <div className="masthead__topline">
          <p>Dokumenterte konsekvenser i Ukraina</p>
          <nav className="masthead__links" aria-label="Sammenligning og kilde">
            <a href="../">Sammenlign perioder i Kyiv</a>
            <a href={EOR_MAP_URL} target="_blank" rel="noreferrer">Kilde: Eyes on Russia ↗</a>
          </nav>
        </div>
        <div className="masthead__title">
          <div>
            <p className="eyebrow">Én periode, to byer</p>
            <h1>Sammenlign byer</h1>
          </div>
          <p className="masthead__intro">
            Velg to av Ukrainas største byer og sammenlign verifiserte registreringer av eksplosjoner
            og skader på sivil infrastruktur i samme tidsperiode.
          </p>
        </div>
      </header>

      <section className="controls controls--cities" aria-label="Velg byer og tidsperiode">
        <CityControl panel="a" city={cityA} onChange={setCityA} />
        <CityControl panel="b" city={cityB} onChange={setCityB} />
        <PeriodControl period={period} onChange={setPeriod} />
        <DifferenceCard summaryA={summaryA} summaryB={summaryB} loading={!resultA || !resultB} />
      </section>

      <section className="comparison-grid" aria-label="Kart for to byer">
        <ComparisonPanel
          panel="a"
          label="By A"
          heading={cityA.name}
          summary={summaryA}
          loading={!resultA}
          error={resultA?.error}
        >
          <ComparisonMap key={cityA.name} bounds={cityA.bounds} groups={resultA?.groups ?? []} />
        </ComparisonPanel>
        <ComparisonPanel
          panel="b"
          label="By B"
          heading={cityB.name}
          summary={summaryB}
          loading={!resultB}
          error={resultB?.error}
        >
          <ComparisonMap key={cityB.name} bounds={cityB.bounds} groups={resultB?.groups ?? []} />
        </ComparisonPanel>
      </section>

      <ComparisonNotes />
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CityComparison />
  </StrictMode>,
)
