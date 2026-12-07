import { divIcon } from 'leaflet'
import type { LatLngBoundsExpression } from 'leaflet'
import { memo, useEffect } from 'react'
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, ZoomControl, useMap, useMapEvents } from 'react-leaflet'
import { EventRecords, formatEventDate } from './EventDetails'
import type { EventGroup, MapView } from './types'

const KYIV_CENTER: [number, number] = [50.4501, 30.5234]
export const EVENT_MARKER_COLOR = '#c62828'
const EVENT_MARKER_STYLE = { color: '#161d20', fillColor: EVENT_MARKER_COLOR, fillOpacity: 0.85, weight: 1 }

type SyncedViewProps = {
  panel: 'a' | 'b'
  view: MapView
  onViewChange: (view: MapView) => void
}

type ComparisonMapProps = {
  groups: EventGroup[]
  bounds?: LatLngBoundsExpression
  syncedView?: SyncedViewProps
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

function SyncedView({ panel, view, onViewChange }: SyncedViewProps) {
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

const EventMarker = memo(function EventMarker({ group }: { group: EventGroup }) {
  const count = group.records.length
  const center: [number, number] = [group.latitude, group.longitude]
  const date = formatEventDate(group.timestamp)
  const registrationCount = `${count} ${count === 1 ? 'registrering' : 'registreringer'}`

  const popup = (
    <Popup className="event-popup" maxHeight={220}>
      <p className="popup-date">{date}</p>
      <p className="popup-count">{registrationCount}</p>
      <EventRecords records={group.records} />
    </Popup>
  )

  if (count === 1) {
    return (
      <CircleMarker center={center} pathOptions={EVENT_MARKER_STYLE} radius={5}>
        {popup}
      </CircleMarker>
    )
  }

  const diameter = Math.max(18, String(count).length * 6 + 8)
  const icon = divIcon({
    className: 'event-count',
    html: `<span style="background-color: ${EVENT_MARKER_COLOR}">${count}</span>`,
    iconSize: [diameter, diameter],
    popupAnchor: [0, -diameter / 2],
  })

  return (
    <Marker position={center} icon={icon} title={`${date}, ${registrationCount}`}>
      {popup}
    </Marker>
  )
})

export default function ComparisonMap({ groups, bounds, syncedView }: ComparisonMapProps) {
  return (
    <MapContainer
      center={bounds ? undefined : KYIV_CENTER}
      zoom={bounds ? undefined : 10}
      bounds={bounds}
      boundsOptions={{ padding: [16, 16] }}
      zoomControl={false}
      className="map"
      preferCanvas
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ZoomControl position="topright" />
      {syncedView && <SyncedView {...syncedView} />}
      {groups.map((group) => (
        <EventMarker key={group.id} group={group} />
      ))}
    </MapContainer>
  )
}
