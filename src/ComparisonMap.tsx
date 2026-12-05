import { useEffect } from 'react'
import { CircleMarker, MapContainer, Popup, TileLayer, ZoomControl, useMap, useMapEvents } from 'react-leaflet'
import type { EorEvent, MapView } from './types'

const KYIV_CENTER: [number, number] = [50.4501, 30.5234]
export const EVENT_MARKER_COLOR = '#c62828'

type ComparisonMapProps = {
  panel: 'a' | 'b'
  events: EorEvent[]
  view: MapView
  onViewChange: (view: MapView) => void
}

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat('nb-NO', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(timestamp))
}

function isViewDifferent(
  current: { lat: number; lng: number; zoom: number },
  next: MapView,
) {
  return (
    Math.abs(current.lat - next.latitude) > 0.00001 ||
    Math.abs(current.lng - next.longitude) > 0.00001 ||
    Math.abs(current.zoom - next.zoom) > 0.01
  )
}

function SyncedView({ panel, view, onViewChange }: Omit<ComparisonMapProps, 'events'>) {
  const map = useMap()

  useEffect(() => {
    const center = map.getCenter()
    if (view.source === panel || !isViewDifferent({ ...center, zoom: map.getZoom() }, view)) {
      return
    }

    map.setView([view.latitude, view.longitude], view.zoom, { animate: false })
  }, [map, panel, view])

  useMapEvents({
    moveend() {
      const center = map.getCenter()
      onViewChange({
        latitude: center.lat,
        longitude: center.lng,
        zoom: map.getZoom(),
        source: panel,
      })
    },
  })

  return null
}

export default function ComparisonMap({ panel, events, view, onViewChange }: ComparisonMapProps) {
  return (
    <MapContainer center={KYIV_CENTER} zoom={10} zoomControl={false} className="map" preferCanvas>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ZoomControl position="topright" />
      <SyncedView panel={panel} view={view} onViewChange={onViewChange} />
      {events.map((event) => (
        <CircleMarker
          key={event.id}
          center={[event.latitude, event.longitude]}
          pathOptions={{ color: '#161d20', fillColor: EVENT_MARKER_COLOR, fillOpacity: 0.85, weight: 1 }}
          radius={5}
        >
          <Popup className="event-popup" maxHeight={220}>
            <p className="popup-date">{formatDate(event.timestamp)}</p>
            <p className="popup-category">{event.category ?? 'Ikke kategorisert'}</p>
            {event.secondaryCategory && <p className="popup-detail">Også: {event.secondaryCategory}</p>}
            {event.sector && <p className="popup-detail">Berørt sektor: {event.sector}</p>}
            {event.description?.trim() && <p className="popup-description">{event.description}</p>}
            {event.sourceUrl && (
              <a href={event.sourceUrl} target="_blank" rel="noreferrer">
                Åpne opprinnelig kilde
              </a>
            )}
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  )
}
