import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import CourseFieldEditor from '@/components/CourseFieldEditor.vue'
import SearchableSelect from '@/components/SearchableSelect.vue'

const props = () => {
  const field = { id: 1, startQuarter: 1, quarterSpan: 2, lessons: 20 }
  return { field, module: { id: 10, name: 'M101', fields: [field, { id: 2, startQuarter: 4, quarterSpan: 1, lessons: 10 }] }, quarterCount: 8, busy: false, error: '' }
}

describe('Lehrgangsfelder', () => {
  it('speichert Gesamtlektionen und den vollständigen Quartalsbereich', async () => {
    const wrapper = mount(CourseFieldEditor, { props: props() })
    await wrapper.get('#lessons-1').setValue('30')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('save')).toEqual([[{ fieldId: 1, startQuarter: 1, endQuarter: 2, lessons: 30 }]])
  })

  it.each(['-1', '1.5', '2147483648'])('ungültige Lektionen %s werden nicht gesendet', async value => {
    const wrapper = mount(CourseFieldEditor, { props: props() })
    await wrapper.get('#lessons-1').setValue(value)
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('save')).toBeUndefined()
    expect(wrapper.text()).toContain('gültige Lektionszahl')
  })

  it('Quartalsbereiche dürfen andere Felder nicht überlappen', async () => {
    const wrapper = mount(CourseFieldEditor, { props: props() })
    await wrapper.get('.range-button').trigger('click')
    const end = wrapper.get('#range-end-1')
    expect(end.find('option[value="4"]').attributes('disabled')).toBeDefined()
    await end.setValue('3')
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('save')?.at(-1)).toEqual([{ fieldId: 1, startQuarter: 1, endQuarter: 3, lessons: 20 }])
  })

  it('während des Speicherns wird kein weiteres Speichern ausgelöst', async () => {
    const wrapper = mount(CourseFieldEditor, { props: { ...props(), busy: true } })
    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('save')).toBeUndefined()
  })
})

describe('Suchauswahl', () => {
  it('filtert ohne Groß-/Kleinschreibung und gibt die ausgewählte ID weiter', async () => {
    const wrapper = mount(SearchableSelect, { props: { id: 'select', modelValue: null, options: [{ value: 1, label: 'Klasse A' }, { value: 2, label: 'Klasse B' }], placeholder: 'Auswählen' } })
    await wrapper.get('.picker-trigger').trigger('click')
    await wrapper.get('input[type="search"]').setValue('KLASSE B')
    expect(wrapper.findAll('.picker-options li')).toHaveLength(1)
    await wrapper.get('.picker-options button').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[2]])
  })
})
