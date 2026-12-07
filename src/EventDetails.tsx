import type { EorEvent } from './types'

const DATE_FORMAT = new Intl.DateTimeFormat('nb-NO', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
})

export function formatEventDate(timestamp: number | null) {
  return timestamp === null ? 'Dato ukjent' : DATE_FORMAT.format(timestamp)
}

export function EventRecords({ records }: { records: EorEvent[] }) {
  return (
    <ol className="event-records">
      {records.map((record) => (
        <li key={record.id}>
          <p className="event-category">{record.category ?? 'Ikke kategorisert'}</p>
          {record.secondaryCategory && <p className="event-detail">Også: {record.secondaryCategory}</p>}
          {record.sector && <p className="event-detail">Berørt sektor: {record.sector}</p>}
          {record.description?.trim() && <p className="event-description">{record.description}</p>}
          {(record.sourceUrl || record.geolocationUrl) && (
            <div className="event-links">
              {record.sourceUrl && (
                <a href={record.sourceUrl} target="_blank" rel="noreferrer">
                  Åpne opprinnelig kilde
                </a>
              )}
              {record.geolocationUrl && (
                <a href={record.geolocationUrl} target="_blank" rel="noreferrer">
                  Geolokalisering
                </a>
              )}
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}
