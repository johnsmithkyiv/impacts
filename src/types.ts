export type Period = {
  label: string
  start: string
  end: string
}

export type EorEvent = {
  id: string
  timestamp: number | null
  category: string | null
  secondaryCategory: string | null
  sector: string | null
  city: string | null
  description: string | null
  sourceUrl: string | null
  geolocationUrl: string | null
  latitude: number
  longitude: number
}

export type EventGroup = {
  id: string
  timestamp: number | null
  latitude: number
  longitude: number
  records: EorEvent[]
}

export type EventSummary = {
  total: number
  perDay: number
}

export type MapView = {
  latitude: number
  longitude: number
  zoom: number
  source: 'a' | 'b'
}
