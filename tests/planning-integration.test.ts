import { beforeEach, describe, expect, it, vi } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import Homepage from '@/pages/homepage.vue'
import WeeklySchedule from '@/components/WeeklySchedule.vue'
import ClassList from '@/components/ClassList.vue'
import LabelControl from '@/components/LabelDeleteControl.vue'
import SearchableSelect from '@/components/SearchableSelect.vue'
import { currentUser } from '@/services/auth'
import { request, ApiError } from '@/services/lehrway-api'
import { confirmAction } from '@/composables/useConfirm'

vi.mock('@/services/lehrway-api', async importOriginal => ({ ...(await importOriginal<object>()), request: vi.fn() }))
vi.mock('@/composables/useConfirm', () => ({ confirmAction: vi.fn() }))

beforeEach(() => {
  currentUser.value = { id: 7, username: 'Planer', email: 'planer@example.test', rolle: 'user' }
  vi.mocked(request).mockReset()
  vi.mocked(confirmAction).mockReset()
})

describe('Homepage und gemeinsame Klassenansichten', () => {
  async function page() {
    localStorage.setItem('lehrway:class-list-limit:7', '2')
    vi.mocked(request).mockImplementation(async path => {
      if (path.startsWith('/klassen?')) return Array.from({ length: 7 }, (_, index) => ({ id: index + 1, bezeichnung: 'Klasse ' + (index + 1), lehrgang_id: 1 })) as any
      if (path.startsWith('/klassen-favoriten')) return { userId: 7, year: 2026, favoriteIds: [] } as any
      if (path.startsWith('/ressourcen')) return [{ id: 10, wochentag: 'Montag', anzahl_raeume: 2 }] as any
      if (path.startsWith('/klasse-ressourcen')) return [{ klasse_id: 7, ressourcen_id: 10 }] as any
      return [] as any
    })
    const wrapper = shallowMount(Homepage, { global: { stubs: { Navbar: true, Footer: true } } })
    await flushPromises()
    return wrapper
  }

  it('Seitenleiste und Wochenansicht erweitern und verkleinern sich gemeinsam', async () => {
    const wrapper = await page()
    const list = wrapper.getComponent(ClassList), week = wrapper.getComponent(WeeklySchedule)
    expect(list.props('classes')).toHaveLength(2)
    expect(week.props('displayedClasses')).toHaveLength(2)
    expect(week.props('classes')).toHaveLength(7)
    list.vm.$emit('toggle-expanded')
    await nextTick()
    expect(list.props('classes')).toHaveLength(7)
    expect(week.props('displayedClasses')).toHaveLength(7)
    week.vm.$emit('toggle-class-views')
    await nextTick()
    expect(list.props('classes')).toHaveLength(2)
    expect(week.props('displayedClasses')).toHaveLength(2)
  })

  it('Suche filtert beide Ansichten, aber nicht die Daten für die Raumrechnung', async () => {
    const wrapper = await page()
    await wrapper.get('input[placeholder="Klassen suchen"]').setValue('Klasse 7')
    expect(wrapper.getComponent(ClassList).props('classes')).toHaveLength(1)
    expect(wrapper.getComponent(WeeklySchedule).props('displayedClasses')).toHaveLength(1)
    const all = wrapper.getComponent(WeeklySchedule).props('classes')
    expect(all).toHaveLength(7)
    expect(all.find(row => row.id === 7)).toMatchObject({ schoolDays: ['Montag'] })
  })

  it('fehlgeschlagenes Neuladen erhält den letzten vollständigen Plan und zeigt die Störung', async () => {
    const wrapper = await page()
    vi.mocked(request).mockRejectedValue(new ApiError(503, 'Server vorübergehend nicht verfügbar.'))
    wrapper.getComponent(WeeklySchedule).vm.$emit('refresh')
    await flushPromises()
    const week = wrapper.getComponent(WeeklySchedule)
    expect(week.props('classes')).toHaveLength(7)
    expect(week.props('refreshError')).toContain('nicht verfügbar')
    expect(week.props('loading')).toBe(false)
  })
})

describe('Labelverwaltung mit API-Anbindung', () => {
  async function control() {
    vi.mocked(request).mockResolvedValue([{ id: 1, name: 'Alt', farbe: '#123456' }])
    const wrapper = mount(LabelControl, { props: { disabled: false, controlId: 'labels' } })
    await flushPromises()
    wrapper.getComponent(SearchableSelect).vm.$emit('update:modelValue', 1)
    await nextTick()
    return wrapper
  }

  it('Umbenennen sendet ID, bisherigen Namen und ursprüngliche Benutzeridentität', async () => {
    const wrapper = await control()
    vi.mocked(request).mockResolvedValue({ changed: true, label: { id: 1, name: 'Neu', farbe: '#123456' } })
    await wrapper.get('#labels-name').setValue('Neu')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith('/labels/1', expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ name: 'Neu', expectedName: 'Alt', expectedUserId: 7 }) }))
    expect(wrapper.emitted('renamed')).toHaveLength(1)
    expect(wrapper.text()).toContain('„Neu“')
  })

  it('Abbrechen löscht kein Label; Bestätigen meldet die Löschung', async () => {
    const wrapper = await control()
    const before = vi.mocked(request).mock.calls.length
    vi.mocked(confirmAction).mockResolvedValueOnce(false)
    await wrapper.get('.danger-button').trigger('click')
    await flushPromises()
    expect(request).toHaveBeenCalledTimes(before)
    vi.mocked(confirmAction).mockResolvedValueOnce(true)
    vi.mocked(request).mockResolvedValue({ success: true })
    await wrapper.get('.danger-button').trigger('click')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith('/labels/1', expect.objectContaining({ method: 'DELETE' }))
    expect(wrapper.emitted('deleted')).toHaveLength(1)
  })

  it('Namenskonflikt zeigt Servermeldung und meldet keinen Erfolg', async () => {
    const wrapper = await control()
    vi.mocked(request).mockRejectedValue(new ApiError(409, 'Label wurde inzwischen geändert.'))
    await wrapper.get('#labels-name').setValue('Neu')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('inzwischen geändert')
    expect(wrapper.emitted('renamed')).toBeUndefined()
  })

  it('Benutzerwechsel behält die ursprüngliche Prüf-ID bei und zeigt den Sitzungskonflikt', async () => {
    const wrapper = await control()
    currentUser.value = { id: 8, username: 'Other', email: 'other@example.test', rolle: 'user' }
    vi.mocked(request).mockRejectedValue(new ApiError(409, 'Die Anmeldung hat sich geändert.'))
    await wrapper.get('#labels-name').setValue('Neu')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith('/labels/1', expect.objectContaining({ body: JSON.stringify({ name: 'Neu', expectedName: 'Alt', expectedUserId: 7 }) }))
    expect(wrapper.text()).toContain('Anmeldung hat sich geändert')
    expect(wrapper.emitted('renamed')).toBeUndefined()
  })
})
