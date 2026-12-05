export type Period = {
  label: string
  start: string
  end: string
}

export type EorEvent = {
  id: string
  timestamp: number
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

export type EventSummary = {
  total: number
  explosions: number
  infrastructureDamage: number
  days: number
  perDay: number
}

export type MapView = {
  latitude: number
  longitude: number
  zoom: number
  source: 'a' | 'b'
}
