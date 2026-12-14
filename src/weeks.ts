import type { EventGroup, Period } from './types'

const MILLISECONDS_PER_DAY = 86_400_000
const MILLISECONDS_PER_WEEK = 7 * MILLISECONDS_PER_DAY

export type IsoWeek = {
  year: number
  number: number
}

export type WeekTotal = IsoWeek & { total: number }

function mondayOfWeek(date: Date) {
  const monday = new Date(date)
  monday.setUTCHours(0, 0, 0, 0)
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7)
  return monday.getTime()
}

function startOfIsoYear(year: number) {
  // January 4 always falls in ISO week 1.
  const january4 = new Date(0)
  january4.setUTCFullYear(year, 0, 4)
  return mondayOfWeek(january4)
}

function startOfWeek({ year, number }: IsoWeek) {
  return startOfIsoYear(year) + (number - 1) * MILLISECONDS_PER_WEEK
}

export function weeksInYear(year: number) {
  return (startOfIsoYear(year + 1) - startOfIsoYear(year)) / MILLISECONDS_PER_WEEK
}

export function adjacentWeek({ year, number }: IsoWeek, step: -1 | 1): IsoWeek {
  const nextNumber = number + step

  if (nextNumber < 1) {
    const previousYear = year - 1
    return { year: previousYear, number: weeksInYear(previousYear) }
  }
  if (nextNumber > weeksInYear(year)) {
    return { year: year + 1, number: 1 }
  }
  return { year, number: nextNumber }
}

export function previousFullWeek(today = new Date()): IsoWeek {
  const monday = mondayOfWeek(today) - MILLISECONDS_PER_WEEK
  const year = new Date(monday + 3 * MILLISECONDS_PER_DAY).getUTCFullYear()
  const number = (monday - startOfIsoYear(year)) / MILLISECONDS_PER_WEEK + 1
  return { year, number }
}

export function periodForWeek({ year, number }: IsoWeek): Period {
  const monday = startOfWeek({ year, number })
  const sunday = monday + 6 * MILLISECONDS_PER_DAY
  return {
    label: `Uke ${number}, ${year}`,
    start: new Date(monday).toISOString().split('T')[0],
    end: new Date(sunday).toISOString().split('T')[0],
  }
}

export function countEventsByWeek(groups: readonly EventGroup[], firstWeek: IsoWeek, lastWeek: IsoWeek): WeekTotal[] {
  const firstMonday = startOfWeek(firstWeek)
  const weekCount = (startOfWeek(lastWeek) - firstMonday) / MILLISECONDS_PER_WEEK + 1
  const counts = Array<number>(Math.max(0, weekCount)).fill(0)

  for (const { timestamp } of groups) {
    if (timestamp === null) continue

    const index = Math.floor((timestamp - firstMonday) / MILLISECONDS_PER_WEEK)
    if (index >= 0 && index < counts.length) {
      counts[index] += 1
    }
  }

  let week = firstWeek
  return counts.map((total) => {
    const entry = { ...week, total }
    week = adjacentWeek(week, 1)
    return entry
  })
}
