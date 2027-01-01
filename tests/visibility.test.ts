import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { request } from '@/services/lehrway-api'
import { currentUser } from '@/services/auth'
import { useClassVisibility } from '@/composables/useClassVisibility'
import type { SchoolClass } from '@/types/lehrway'

vi.mock('@/services/lehrway-api', () => ({ request: vi.fn(), json: (method: string, body: unknown) => ({ method, body: JSON.stringify(body) }) }))

function state() {
  const classes = ref<SchoolClass[]>([10, 2, 1, 4, 3, 8].map(id => ({ id, name: 'Klasse ' + id, schoolDays: [], lehrgang_id: 1 })))
  const year = ref('2026/27'), key = ref('visibility:1'), searching = ref(false)
  const scope = effectScope()
  const result = scope.run(() => useClassVisibility(classes, key, year, searching))!
  return { ...result, classes, year, key, searching, stop: () => scope.stop() }
}

describe('Klassenbegrenzung und Favoriten', () => {
  beforeEach(() => {
    currentUser.value = { id: 1, username: 'Test', email: 'test@example.test', rolle: 'user' }
    vi.mocked(request).mockReset()
    vi.mocked(request).mockResolvedValue({ userId: 1, year: 2026, favoriteIds: [] })
  })

  it('sortiert numerisch und zeigt standardmäßig fünf Klassen', () => {
    const s = state()
    expect(s.visibleClasses.value.map(c => c.id)).toEqual([1, 2, 3, 4, 8])
    expect(s.hiddenClassCount.value).toBe(1)
    s.stop()
  })

  it('akzeptiert freie positive ganze Zahlen und ignoriert ungültige Limits', () => {
    const s = state()
    s.setLimit(3)
    for (const value of [0, -1, 1.5, NaN, Infinity]) s.setLimit(value)
    expect(s.limit.value).toBe(3)
    expect(s.visibleClasses.value).toHaveLength(3)
    expect(localStorage.getItem(s.key.value)).toBe('3')
    s.stop()
  })

  it('Erweitern und Suche zeigen alle Klassen, ohne die Ausgangsliste zu verändern', async () => {
    const s = state()
    s.setLimit(2)
    s.toggleExpanded()
    expect(s.visibleClasses.value).toHaveLength(6)
    s.toggleExpanded()
    s.searching.value = true
    await nextTick()
    expect(s.visibleClasses.value).toHaveLength(6)
    expect(s.classes.value).toHaveLength(6)
    s.stop()
  })

  it('Favoriten stehen vorne und bestehende Favoriten erhöhen ein zu kleines Gerätelimit', async () => {
    localStorage.setItem('visibility:1', '1')
    vi.mocked(request).mockResolvedValue({ userId: 1, year: 2026, favoriteIds: [10, 4, 4] })
    const s = state()
    expect(await s.loadFavorites()).toBe(true)
    expect(s.limit.value).toBe(2)
    expect(s.visibleClasses.value.map(c => c.id)).toEqual([4, 10])
    s.setLimit(1)
    expect(s.limit.value).toBe(2)
    expect(s.favoritesError.value).toContain('Entferne zuerst')
    s.stop()
  })

  it('klickt tatsächlich die ausgewählte ID; weiteres Favorisieren über Limit wird nicht gesendet', async () => {
    const s = state()
    await s.loadFavorites()
    s.setLimit(1)
    vi.mocked(request).mockResolvedValue({ userId: 1, year: 2026, favoriteIds: [10] })
    await s.toggleFavorite(10)
    expect(vi.mocked(request).mock.calls.at(-1)![0]).toBe('/klassen-favoriten/10')
    const calls = vi.mocked(request).mock.calls.length
    await s.toggleFavorite(4)
    expect(request).toHaveBeenCalledTimes(calls)
    expect(s.favoriteIds.value).toEqual([10])
    s.stop()
  })

  it('fremde oder ungültige Antwortdaten werden verworfen', async () => {
    const s = state()
    for (const result of [
      { userId: 2, year: 2026, favoriteIds: [1] },
      { userId: 1, year: 2027, favoriteIds: [1] },
      { userId: 1, year: 2026, favoriteIds: [-1] },
    ]) {
      vi.mocked(request).mockResolvedValue(result)
      expect(await s.loadFavorites()).toBe(false)
      expect(s.favoriteIds.value).toEqual([])
    }
    s.stop()
  })

  it('eine alte Antwort überschreibt nach Jahreswechsel nicht die neue Ansicht', async () => {
    let resolve!: (value: unknown) => void
    vi.mocked(request).mockImplementation(() => new Promise(r => { resolve = r }))
    const s = state()
    const pending = s.loadFavorites()
    s.year.value = '2027/28'
    resolve({ userId: 1, year: 2026, favoriteIds: [10] })
    await pending
    expect(s.favoriteIds.value).toEqual([])
    expect(s.favoritesReady.value).toBe(false)
    s.stop()
  })

  it('Benutzerwechsel verwirft vorherige Favoriten', async () => {
    const s = state()
    vi.mocked(request).mockResolvedValue({ userId: 1, year: 2026, favoriteIds: [10] })
    await s.loadFavorites()
    vi.mocked(request).mockResolvedValue({ userId: 2, year: 2026, favoriteIds: [] })
    currentUser.value = { id: 2, username: 'Other', email: 'other@example.test', rolle: 'user' }
    await flushPromises()
    expect(s.favoriteIds.value).toEqual([])
    s.stop()
  })

  it('funktioniert auch bei blockiertem Browserspeicher', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    const s = state()
    expect(s.limit.value).toBe(5)
    expect(() => s.setLimit(3)).not.toThrow()
    expect(s.limit.value).toBe(3)
    s.stop()
  })
})
