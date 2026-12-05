import { latLng } from 'leaflet'
import type { EorEvent, EventGroup, EventSummary, Period } from './types'

export const EVENT_GROUP_DISTANCE_METERS = 200
const MILLISECONDS_PER_DAY = 86_400_000

function createGroup(records: EorEvent[]): EventGroup {
  const { id, timestamp } = records[0]
  const latitude = records.reduce((sum, record) => sum + record.latitude, 0) / records.length
  const longitude = records.reduce((sum, record) => sum + record.longitude, 0) / records.length

  return { id, timestamp, latitude, longitude, records }
}

function groupSameDay(records: EorEvent[]): EventGroup[] {
  const positions = records.map(({ latitude, longitude }) => latLng(latitude, longitude))
  const remaining = new Set(records.keys())
  const groups: EventGroup[] = []

  for (const first of remaining) {
    remaining.delete(first)
    const connected = [first]

    // Visit newly added neighbors too, so nearby points can form a chain.
    for (const index of connected) {
      for (const candidate of remaining) {
        if (positions[index].distanceTo(positions[candidate]) <= EVENT_GROUP_DISTANCE_METERS) {
          remaining.delete(candidate)
          connected.push(candidate)
        }
      }
    }

    groups.push(createGroup(connected.map((index) => records[index])))
  }

  return groups
}

export function groupEvents(records: EorEvent[]): EventGroup[] {
  const recordsByDate = new Map<number, EorEvent[]>()
  const groups: EventGroup[] = []

  for (const record of records) {
    if (record.timestamp === null) {
      groups.push(createGroup([record]))
      continue
    }

    const date = Math.floor(record.timestamp / MILLISECONDS_PER_DAY)
    const sameDate = recordsByDate.get(date)
    if (sameDate) {
      sameDate.push(record)
    } else {
      recordsByDate.set(date, [record])
    }
  }

  for (const sameDate of recordsByDate.values()) {
    groups.push(...groupSameDay(sameDate))
  }

  return groups
}

export function summariseEvents(groups: EventGroup[], period: Period): EventSummary {
  const start = Date.parse(`${period.start}T00:00:00.000Z`)
  const end = Date.parse(`${period.end}T00:00:00.000Z`)
  const days = Math.round((end - start) / MILLISECONDS_PER_DAY) + 1

  return {
    total: groups.length,
    perDay: days > 0 ? groups.length / days : 0,
  }
}
