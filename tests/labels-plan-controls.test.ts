import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount, shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import ClassLabels from '@/components/ClassLabels.vue'
import SearchableSelect from '@/components/SearchableSelect.vue'
import LabelColorPicker from '@/components/LabelColorPicker.vue'
import CoursePlan from '@/components/CoursePlan.vue'
import CourseFieldEditor from '@/components/CourseFieldEditor.vue'
import ClassEditorDrawer from '@/components/ClassEditorDrawer.vue'
import { request } from '@/services/lehrway-api'
import { resolveConfirmation } from '@/composables/useConfirm'

vi.mock('@/services/lehrway-api', async importOriginal => ({ ...(await importOriginal<object>()), request: vi.fn() }))
beforeEach(() => { vi.mocked(request).mockReset(); resolveConfirmation(false) })

describe('Klassenlabels', () => {
  const assigned = () => ({ klasse_id: 10, label_id: 1, name: 'A', farbe: '#ffffff' })
  async function labels(hasAssigned = false) {
    vi.mocked(request).mockResolvedValue([{ id: 1, name: 'A', farbe: '#ffffff' }, { id: 2, name: 'B', farbe: '#000000' }])
    const wrapper = shallowMount(ClassLabels, { props: { classId: 10, labels: hasAssigned ? [assigned()] : [], loading: false, ready: true, loadError: '', disabled: false } })
    await flushPromises()
    return wrapper
  }

  it('bereits zugeordnete Labels werden nicht erneut angeboten', async () => {
    const wrapper = await labels(true)
    expect(wrapper.getComponent(SearchableSelect).props('options')).toEqual([{ value: 2, label: 'B' }])
  })

  it('vorhandenes Label verwendet seine gemeinsame Farbe und meldet die gespeicherte Zuordnung', async () => {
    const wrapper = await labels()
    wrapper.getComponent(SearchableSelect).vm.$emit('update:modelValue', 2)
    await nextTick()
    vi.mocked(request).mockResolvedValue({ klasse_id: 10, label_id: 2, name: 'B', farbe: '#000000' })
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith('/klassen/10/labels', expect.objectContaining({ body: JSON.stringify({ name: 'B', farbe: '#000000' }) }))
    expect(wrapper.emitted('saved')?.at(-1)).toEqual([{ klasse_id: 10, label_id: 2, name: 'B', farbe: '#000000' }])
  })

  it('neues Label wird getrimmt und mit gewählter Farbe gespeichert', async () => {
    const wrapper = await labels()
    await wrapper.findAll('.mode-switch button').at(-1)!.trigger('click')
    await wrapper.get('form input[type="text"]').setValue(' Eigen ')
    wrapper.getComponent(LabelColorPicker).vm.$emit('update:modelValue', '#ABCDEF')
    await nextTick()
    vi.mocked(request).mockResolvedValue({ klasse_id: 10, label_id: 3, name: 'Eigen', farbe: '#abcdef' })
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith('/klassen/10/labels', expect.objectContaining({ body: JSON.stringify({ name: 'Eigen', farbe: '#abcdef' }) }))
    expect(wrapper.emitted('saved')).toHaveLength(1)
  })

  it('doppelt zugeordnetes Label wird bereits im Formular abgefangen', async () => {
    const wrapper = await labels(true)
    const calls = vi.mocked(request).mock.calls.length
    await wrapper.findAll('.mode-switch button').at(-1)!.trigger('click')
    await wrapper.get('form input[type="text"]').setValue(' a ')
    await wrapper.get('form').trigger('submit')
    expect(request).toHaveBeenCalledTimes(calls)
    expect(wrapper.text()).toContain('hat dieses Label bereits')
  })

  it('Farbänderung gilt dem gemeinsamen Label und liefert normalisierte Farbe zurück', async () => {
    const wrapper = await labels(true)
    await wrapper.get('.badge-color-button').trigger('click')
    vi.mocked(request).mockResolvedValue({ label_id: 1, farbe: '#abcdef' })
    wrapper.getComponent(LabelColorPicker).vm.$emit('update:modelValue', '#ABCDEF')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith('/klassen/10/labels/1/farbe', expect.objectContaining({ method: 'PATCH' }))
    expect(wrapper.emitted('color-changed')).toEqual([[{ label_id: 1, farbe: '#abcdef' }]])
  })

  it('Entfernen aus einer Klasse verwendet den Zuordnungs-Endpunkt', async () => {
    const wrapper = await labels(true)
    vi.mocked(request).mockResolvedValue({ success: true })
    await wrapper.get('.remove-label-button').trigger('click')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith('/klassen/10/labels/1', expect.objectContaining({ method: 'DELETE' }))
    expect(wrapper.emitted('removed')).toEqual([[{ klasse_id: 10, label_id: 1 }]])
  })

  it('ungültige Serverantwort wird nicht als gespeichertes Label weitergereicht', async () => {
    const wrapper = await labels()
    wrapper.getComponent(SearchableSelect).vm.$emit('update:modelValue', 2)
    await nextTick()
    vi.mocked(request).mockResolvedValue({ klasse_id: -1, label_id: 2, name: 'B' })
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.emitted('saved')).toBeUndefined()
    expect(wrapper.text()).toContain('ungültige Label-Daten')
    expect(wrapper.emitted('busy-change')?.at(-1)).toEqual([false])
  })
})

describe('Lehrplan-Steuerung', () => {
  const props = () => ({ course: { id: 1, name: 'IMS', semesteranzahl: 4, modules: [{ id: 10, name: 'M101', fields: [{ id: 11, startQuarter: 2, quarterSpan: 2, lessons: 20 }] }] }, busy: false, error: '', successVersion: 0 })

  it('verbundene Quartale rendern ein Feld mit passender Spaltenbreite', () => {
    const wrapper = shallowMount(CoursePlan, { props: props() })
    expect(wrapper.findAll('.lesson-button')).toHaveLength(1)
    expect(wrapper.get('.lesson-button').element.parentElement?.getAttribute('colspan')).toBe('2')
    expect(wrapper.text()).toContain('20 Lektionen')
  })

  it('freie Bereiche lassen sich auswählen; ein dazwischen belegtes Feld wird abgewiesen', async () => {
    const wrapper = shallowMount(CoursePlan, { props: props() })
    const buttons = wrapper.findAll('.quarter-button')
    await buttons[0]!.trigger('click')
    await buttons[1]!.trigger('click')
    expect(wrapper.emitted('add-field')).toBeUndefined()
    expect(wrapper.text()).toContain('bereits ein anderes Feld')
    await wrapper.setProps({ successVersion: 1 })
    const free = wrapper.findAll('.quarter-button')
    await free[1]!.trigger('click')
    await free[2]!.trigger('click')
    expect(wrapper.emitted('add-field')?.at(-1)).toEqual([{ moduleName: 'M101', startQuarter: 4, endQuarter: 5 }])
  })

  it('Feldeditor reicht Speichern weiter und lässt sich schließen', async () => {
    const wrapper = shallowMount(CoursePlan, { props: props() })
    await wrapper.get('.lesson-button').trigger('click')
    const editor = wrapper.getComponent(CourseFieldEditor)
    const update = { fieldId: 11, startQuarter: 2, endQuarter: 3, lessons: 30 }
    editor.vm.$emit('save', update)
    expect(wrapper.emitted('save-field')).toEqual([[update]])
    editor.vm.$emit('cancel')
    await nextTick()
    expect(wrapper.findComponent(CourseFieldEditor).exists()).toBe(false)
  })

  it('Modulname wird nach Bearbeiten als Änderung mit Modul-ID ausgegeben', async () => {
    const wrapper = shallowMount(CoursePlan, { props: props() })
    await wrapper.findAll('button').find(button => button.text() === 'Bearbeiten')!.trigger('click')
    await wrapper.get('form input').setValue(' Neuer Name ')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('rename-module')).toEqual([[{ moduleId: 10, name: 'Neuer Name' }]])
  })
})

describe('Klassen-Sidebar', () => {
  it('Öffnen/Schließen verwaltet Fokus; Speichern verhindert Schließen', async () => {
    // jsdom implements dialog elements without the native browser methods.
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true, writable: true,
      value: function (this: HTMLDialogElement) { this.setAttribute('open', '') },
    })
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true, writable: true,
      value: function (this: HTMLDialogElement) { this.removeAttribute('open') },
    })
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()
    const wrapper = mount(ClassEditorDrawer, { attachTo: document.body, props: { open: true, busy: false } })
    await flushPromises()
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Klassenbearbeitung schließen')
    await wrapper.setProps({ busy: true })
    document.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }))
    expect(wrapper.emitted('close')).toBeUndefined()
    await wrapper.setProps({ busy: false, open: false })
    await flushPromises()
    expect(document.activeElement).toBe(trigger)
    wrapper.unmount()
    trigger.remove()
  })
})
