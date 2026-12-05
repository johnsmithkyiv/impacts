import type { EorEvent, Period } from './types'

export const EOR_LAYER_URL =
  'https://services-eu1.arcgis.com/06WOSMGHsCnaFyMp/arcgis/rest/services/EoR_completed_entries/FeatureServer/0'

export const EOR_MAP_URL = 'https://www.info-res.org/eyes-on-russia/maps/eyes-on-russia-map/'

const PAGE_SIZE = 1000

export type CityQuery = {
  name: string
  aliases?: readonly string[]
  province?: string
}

type ArcGisGeoJsonFeature = {
  type: 'Feature'
  geometry: { type: 'Point'; coordinates: [number, number] }
  properties: {
    OBJECTID?: number
    Entry_Number?: string
    TIMESTAMP?: number | null
    Primary_category?: string
    Secondary_category?: string
    Sector_affected?: string
    Town_or_City?: string
    Description?: string
    Link?: string
    Link_geolocation?: string
  }
}

type ArcGisGeoJsonResponse = {
  features: ArcGisGeoJsonFeature[]
  exceededTransferLimit?: boolean
  error?: { message: string; details?: string[] }
}

function toUtcRange(period: Period) {
  const start = Date.parse(`${period.start}T00:00:00.000Z`)
  const end = Date.parse(`${period.end}T23:59:59.999Z`)

  if (Number.isNaN(start) || Number.isNaN(end) || start > end) {
    throw new Error('Velg en gyldig start- og sluttdato.')
  }

  return `${start},${end}`
}

function toEvent(feature: ArcGisGeoJsonFeature): EorEvent {
  const [longitude, latitude] = feature.geometry.coordinates
  const { properties } = feature
  const id =
    properties.OBJECTID?.toString() ??
    properties.Entry_Number ??
    `${longitude}-${latitude}-${properties.TIMESTAMP ?? 'unknown'}`

  return {
    id,
    timestamp: properties.TIMESTAMP ?? null,
    category: properties.Primary_category ?? null,
    secondaryCategory: properties.Secondary_category ?? null,
    sector: properties.Sector_affected ?? null,
    city: properties.Town_or_City ?? null,
    description: properties.Description ?? null,
    sourceUrl: properties.Link ?? null,
    geolocationUrl: properties.Link_geolocation ?? null,
    latitude,
    longitude,
  }
}

function sqlString(value: string) {
  return `'${value.replaceAll("'", "''")}'`
}

export async function fetchCityEvents(city: CityQuery, period: Period, signal?: AbortSignal): Promise<EorEvent[]> {
  const events: EorEvent[] = []
  const time = toUtcRange(period)
  const cityNames = [city.name, ...(city.aliases ?? [])].map(sqlString)
  const filters = [
    `Town_or_City IN (${cityNames.join(', ')})`,
    "(Primary_category IN ('Bombing or Explosion', 'Civilian Infrastructure Damage') OR Secondary_category IN ('Bombing or Explosion', 'Civilian Infrastructure Damage'))",
  ]
  if (city.province) {
    filters.push(`province = ${sqlString(city.province)}`)
  }
  const where = filters.join(' AND ')

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const params = new URLSearchParams({
      f: 'geojson',
      where,
      time,
      outFields:
        'OBJECTID,Entry_Number,TIMESTAMP,Primary_category,Secondary_category,Sector_affected,Town_or_City,Description,Link,Link_geolocation',
      returnGeometry: 'true',
      outSR: '4326',
      resultOffset: String(offset),
      resultRecordCount: String(PAGE_SIZE),
      orderByFields: 'TIMESTAMP DESC, OBJECTID DESC',
    })
    const response = await fetch(`${EOR_LAYER_URL}/query?${params.toString()}`, { signal })

    if (!response.ok) {
      throw new Error(`Datakilden svarte med ${response.status}.`)
    }

    const page = (await response.json()) as ArcGisGeoJsonResponse
    if (page.error) {
      throw new Error(page.error.details?.join(' ') || page.error.message)
    }

    events.push(...page.features.map(toEvent))

    if (!page.exceededTransferLimit && page.features.length < PAGE_SIZE) {
      return events
    }
  }
}

export function fetchKyivEvents(period: Period, signal?: AbortSignal) {
  return fetchCityEvents({ name: 'Kyiv' }, period, signal)
}
