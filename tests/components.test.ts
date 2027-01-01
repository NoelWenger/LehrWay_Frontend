import { describe, expect, it, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import PasswordInput from '@/components/PasswordInput.vue'
import PasswordStrength from '@/components/PasswordStrength.vue'
import ClassList from '@/components/ClassList.vue'
import WeeklySchedule from '@/components/WeeklySchedule.vue'
import { confirmAction } from '@/composables/useConfirm'
import type { SchoolClass } from '@/types/lehrway'

vi.mock('@/composables/useConfirm', () => ({ confirmAction: vi.fn() }))
const klass = (id: number, days: SchoolClass['schoolDays'] = []): SchoolClass => ({ id, name: 'Klasse ' + id, schoolDays: days, lehrgang_id: 1 })
const weekProps = () => ({
  classes: [klass(1), klass(2, ['Montag'])], displayedClasses: [klass(1)],
  classesExpanded: false, hiddenClassCount: 1, searching: false,
  rules: [{ id: 1, classAId: 1, classBId: 2 }],
  rooms: ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'].map((day, id) => ({ id, day, capacity: 1 })) as any,
  labels: [], selectedClassId: null, schoolYear: '2026/27', busy: false,
  loading: false, lastLoadedAt: null, refreshError: '', canGoNextYear: true,
})

describe('Passwortfelder und Stärke', () => {
  it('Auge schaltet Sichtbarkeit, ist kein Submit und reicht Eingaben weiter', async () => {
    const wrapper = mount(PasswordInput, { props: { id: 'password', modelValue: 'geheim' } })
    expect(wrapper.get('input').attributes('type')).toBe('password')
    expect(wrapper.get('button').attributes('type')).toBe('button')
    await wrapper.get('button').trigger('click')
    expect(wrapper.get('input').attributes('type')).toBe('text')
    expect(wrapper.get('button').attributes('aria-pressed')).toBe('true')
    await wrapper.get('input').setValue('neu')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['neu'])
    await wrapper.setProps({ disabled: true })
    expect(wrapper.get('input').attributes('type')).toBe('password')
    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
  })

  it.each([
    ['123', 'Mindestens 8 Zeichen'], ['        ', 'Leerzeichen'],
    ['ä'.repeat(37), '72 UTF-8-Bytes'], ['123456789012345', 'Schwach'],
    ['Ein langer eigener Satz für Lehrway!', 'Sehr gut'],
  ])('Stärke/Grenzen: %s', (password, text) => {
    expect(mount(PasswordStrength, { props: { password } }).text()).toContain(text)
  })

  it('zählt Unicode-Zeichen und UTF-8-Bytes getrennt', () => {
    expect(mount(PasswordStrength, { props: { password: '🙂'.repeat(8) } }).text()).toContain('8 Zeichen · 32/72 Bytes')
  })
})

describe('Klassenliste', () => {
  const props = () => ({ classes: [klass(1), klass(2)], totalCount: 8, selectedClassId: null, disabled: false, searching: false, limit: 5, expanded: false, hiddenClassCount: 6, favoriteIds: [1, 2], favoritesReady: true })

  it('eine Zahl unter der Favoritenzahl wird unmittelbar im Eingabefeld zurückgesetzt', async () => {
    const wrapper = mount(ClassList, { props: props() })
    const input = wrapper.get('input[type="number"]')
    await input.setValue('1')
    expect((input.element as HTMLInputElement).value).toBe('5')
    expect(wrapper.emitted('change-limit')?.every(event => event[0] === 5)).toBe(true)
  })

  it('freie Zahl wird übernommen, Dezimalzahl beim Verlassen zurückgesetzt', async () => {
    const wrapper = mount(ClassList, { props: props() })
    const input = wrapper.get('input[type="number"]')
    await input.setValue('7')
    await input.trigger('blur')
    expect(wrapper.emitted('change-limit')?.at(-1)).toEqual([7])
    await input.setValue('3.5')
    await input.trigger('blur')
    expect((input.element as HTMLInputElement).value).toBe('5')
  })

  it('Suchansicht blendet das Mengenfeld aus', () => {
    expect(mount(ClassList, { props: { ...props(), searching: true } }).find('input[type="number"]').exists()).toBe(false)
  })
})

describe('Wochenplan', () => {
  it('vor 2026/27 gibt es keinen Zurück-Pfeil; danach funktioniert er', async () => {
    const wrapper = mount(WeeklySchedule, { props: weekProps() })
    expect(wrapper.find('[aria-label="Vorheriges Schuljahr"]').exists()).toBe(false)
    await wrapper.setProps({ schoolYear: '2027/28' })
    await wrapper.get('[aria-label="Vorheriges Schuljahr"]').trigger('click')
    expect(wrapper.emitted('change-year')).toEqual([[-1]])
  })

  it('ausgeblendete Klassen zählen bei Konflikten und Raumverbrauch mit', async () => {
    const wrapper = mount(WeeklySchedule, { props: weekProps() })
    expect(wrapper.findAll('#weekly-class-rows .class-name-cell')).toHaveLength(1)
    vi.mocked(confirmAction).mockResolvedValueOnce(false)
    await wrapper.get('.school-day-button').trigger('click')
    await flushPromises()
    expect(vi.mocked(confirmAction).mock.calls.at(-1)?.[0].message).toContain('Klasse 1 und Klasse 2')
    expect(vi.mocked(confirmAction).mock.calls.at(-1)?.[0].message).toContain('fehlt ein Raum')
  })

  it('Konflikt kann abgebrochen oder ausdrücklich bestätigt werden', async () => {
    const wrapper = mount(WeeklySchedule, { props: weekProps() })
    vi.mocked(confirmAction).mockResolvedValueOnce(false)
    await wrapper.get('.school-day-button').trigger('click')
    await flushPromises()
    expect(wrapper.emitted('toggle-day')).toBeUndefined()
    vi.mocked(confirmAction).mockResolvedValueOnce(true)
    await wrapper.get('.school-day-button').trigger('click')
    await flushPromises()
    expect(wrapper.emitted('toggle-day')).toEqual([[1, 'Montag']])
  })

  it('Erweitern löst das gemeinsame Ereignis aus und busy verhindert Änderungen', async () => {
    const wrapper = mount(WeeklySchedule, { props: weekProps() })
    const toggle = wrapper.get('[aria-controls="sidebar-class-list weekly-class-rows"]')
    await toggle.trigger('click')
    expect(wrapper.emitted('toggle-class-views')).toHaveLength(1)
    await wrapper.setProps({ busy: true })
    await wrapper.get('[aria-label="Nächstes Schuljahr"]').trigger('click')
    expect(wrapper.emitted('change-year')).toBeUndefined()
  })
})
