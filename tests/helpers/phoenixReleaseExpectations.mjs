import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { initialScheduleMonth, parseScheduleMonth, scheduleMonthDate, scheduleReviewLeadIn, shiftScheduleMonth } from '../../src/utils/homeScheduleMonth.js'

const root = path.resolve(import.meta.dirname, '../..')
const baseline = 'dc37e3e55f6edb05aaba4b629863f2bc72eddee6'
export const phoenixId = '100322-urplus'
export const previousJsonBytes = file =>
  execFileSync('git', ['show', baseline + ':' + file], { cwd: root, maxBuffer: 16 * 1024 * 1024 })
export const previousJson = file => JSON.parse(previousJsonBytes(file))
export const expectedPhoenixHistory = {
  trungRelease: '01/12/2026', trungReturn: '01/02/2027',
  seaRelease: '01/04/2027', seaReturn: '01/06/2027',
}
const additions = [
  ['100322-urplus', 'CN', '2026-12-01', false, 1, 'owner', 'owner-confirmed'],
  ['100322-urplus', 'CN', '2027-02-01', true, 1, 'owner', 'owner-projected'],
  ['100322-urplus', 'SEA', '2027-04-01', false, 1, 'owner', 'owner-projected'],
  ['100322-urplus', 'SEA', '2027-06-01', true, 1, 'owner', 'owner-projected'],
  ['blacksperm-urplus', 'SEA', '2026-12-01', false, 1, 'character-history', 'community-month-local-date'],
  ['100316-urplus', 'SEA', '2026-12-15', true, 2, 'character-history', 'community-month-local-date'],
]
const eventKey = row => JSON.stringify([row.characterId, row.server, row.isReturn])
const slotKey = row => JSON.stringify([row.server, row.date, row.sortOrder])
const addedKeys = new Set(additions.map(([characterId, server, , isReturn]) => eventKey({ characterId, server, isReturn })))
export const isReleaseScheduleAddition = row => addedKeys.has(eventKey(row))

export function assertPhoenixSchedule(rows) {
  assert.equal(rows.length, 38)
  assert.equal(new Set(rows.map(slotKey)).size, 38)
  assert.equal(new Set(rows.map(eventKey)).size, 38)
  const added = rows.filter(isReleaseScheduleAddition)
  assert.deepEqual(added.map(row => [row.characterId, row.server, row.date, row.isReturn, row.sortOrder, row.source, row.verificationStatus]), additions)
  assert.ok(added.every(row => row.status === 'planned' && row.bannerImage && !row.datePrecision))
  const oldRows = rows.filter(row => !isReleaseScheduleAddition(row))
  assert.deepEqual(oldRows, previousJson('src/data/releaseSchedule.json'))
  return oldRows
}

export function expectedLibrarySummaries(previousRows) {
  return previousRows.map(row => {
    if (row.id !== '100321-urplus') return row
    const { libraryFeatured, ...summary } = row
    assert.equal(libraryFeatured, true)
    return { ...summary, releaseTrung: '01/11/2026', releaseSea: '15/03/2027' }
  })
}

export function assertPhoenixCatalog(rows, language) {
  const previous = previousJson(language === 'en' ? 'src/data/characters_en.json' : 'src/data/characters.json')
  assert.equal(previous.length, 180)
  assert.equal(rows.length, 181)
  assert.equal(new Set(rows.map(row => row.id)).size, 181)
  assert.deepEqual(rows.filter(row => row.id !== phoenixId), previous)
  const phoenix = rows.find(row => row.id === phoenixId)
  assert.ok(phoenix)
  assert.equal(phoenix.tier, 'UR+')
  assert.equal(phoenix.name, language === 'en' ? 'Phoenix Man' : 'Phượng Hoàng')
}

export function assertChildIdLimitedToRequestLifecycle(source) {
  const start = source.indexOf('const hasCompleteLocalChildDetail')
  const end = source.indexOf('watch([() => props.id, locale]', start)
  assert.ok(start >= 0 && end > start)
  assert.doesNotMatch(source.slice(0, start) + source.slice(end), /100320-urplus/)
  const requests = source.slice(start, end)
  assert.match(requests, /detail\?\.id === '100320-urplus'/)
  assert.match(requests, /hasCompleteLocalChildDetail\(localDetail\)/)
}

export function assertHomeScheduleSelection(source) {
  const start = source.indexOf('const resolveScheduleMonth = ')
  const end = source.indexOf('const currentDate =', start)
  assert.ok(start >= 0 && end > start)
  const select = new Function('parseScheduleMonth', 'initialScheduleMonth', 'scheduleReviewLeadIn',
    source.slice(start, end) + '\nreturn resolveScheduleMonth')(parseScheduleMonth, initialScheduleMonth, scheduleReviewLeadIn)
  const review = new Date('2026-11-30T00:00:00+07:00')
  assert.equal(select(undefined, review), '2026-12')
  assert.equal(select('bad', review), '2026-12')
  assert.equal(select('2026-10', review), '2026-10')
  assert.equal(select(undefined, new Date('2026-11-29T23:59:59+07:00')), '2026-11')
  assert.equal(select(null, new Date('2026-12-01T00:00:00+07:00')), '2026-12')
  assert.equal(select('2026-00', new Date('2027-01-01T00:00:00+07:00')), '2027-01')
  assert.match(source, /scheduleMonthDate\(resolveScheduleMonth\(route\.query\.month\)\)/)
  assert.match(source, /watch\(\(\) => route\.query\.month, month => \{\s*currentDate\.value = scheduleMonthDate\(resolveScheduleMonth\(month\)\)/)
  const handlersStart = source.indexOf('const nextMonth =')
  const handlersEnd = source.indexOf('const servers =', handlersStart)
  assert.ok(handlersStart >= 0 && handlersEnd > handlersStart)
  const date = { value: scheduleMonthDate(select(undefined, review)) }
  const month = { get value() {
    return date.value.getFullYear() + '-' + String(date.value.getMonth() + 1).padStart(2, '0')
  } }
  const destinations = []
  const { nextMonth, prevMonth } = new Function('currentDate','currentMonthStr','hasNextMonth','hasPrevMonth','transitionName','router','route',
    source.slice(handlersStart, handlersEnd) + '\nreturn { nextMonth, prevMonth }')(
      date, month, { value: Boolean(shiftScheduleMonth('2026-12', 1)) }, { value: Boolean(shiftScheduleMonth('2026-12', -1)) }, {},
      { replace: value => destinations.push(value.query) }, { query: { lang: 'vi' } },
    )
  nextMonth()
  prevMonth()
  prevMonth()
  assert.deepEqual(destinations, [{ lang: 'vi', month: '2027-01' }, { lang: 'vi', month: '2026-12' }, { lang: 'vi', month: '2026-11' }])
}
