import type { LatLngBoundsLiteral } from 'leaflet'
import type { CityQuery } from './eor'

export type City = CityQuery & {
  bounds: LatLngBoundsLiteral
}

// Startutsnitt fra OpenStreetMaps bygrenser, avrundet utover.
export const KYIV: City = { name: 'Kyiv', bounds: [[50.213, 30.236], [50.591, 30.827]] }

export const CITIES: readonly City[] = [
  KYIV,
  { name: 'Kharkiv', bounds: [[49.878, 36.105], [50.105, 36.456]] },
  {
    name: 'Odesa',
    aliases: ['Odessa', 'Odesa\r'],
    province: 'Odesa Oblast',
    bounds: [[46.342, 30.611], [46.630, 30.832]],
  },
  { name: 'Dnipro', aliases: ['Dnipropetrovsk'], bounds: [[48.355, 34.748], [48.577, 35.243]] },
  { name: 'Donetsk', bounds: [[47.875, 37.525], [48.090, 37.999]] },
  { name: 'Lviv', bounds: [[49.768, 23.898], [49.904, 24.134]] },
  {
    name: 'Zaporizhzhia',
    aliases: ['Zaporizhia ', 'Zaporizhzia', 'Zaporizizha', 'Zaporizja', 'Zaporizhzha'],
    bounds: [[47.752, 34.986], [47.955, 35.370]],
  },
  { name: 'Kryvyi Rih', bounds: [[47.650, 33.139], [48.196, 33.601]] },
  {
    name: 'Mykolaiv',
    aliases: ['Mykolajiv', 'Mykolayiv'],
    province: 'Mykolaiv Oblast',
    bounds: [[46.818, 31.880], [47.048, 32.136]],
  },
  {
    name: 'Mariupol',
    aliases: ["Mariupol'", "Mariupil'"],
    province: 'Donetsk Oblast',
    bounds: [[47.027, 37.465], [47.230, 37.756]],
  },
]
