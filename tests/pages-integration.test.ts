import { beforeEach, describe, expect, it, vi } from 'vitest'
import { shallowMount, flushPromises, type VueWrapper } from '@vue/test-utils'
import { nextTick } from 'vue'
import Profile from '@/pages/profilpage.vue'
import Users from '@/pages/benutzerpage.vue'
import Logs from '@/pages/logpage.vue'
import Courses from '@/pages/lehrgangpage.vue'
import CoursePlan from '@/components/CoursePlan.vue'
import PasswordChange from '@/components/PasswordChangeForm.vue'
import { currentUser, logout } from '@/services/auth'
import { ApiError, request } from '@/services/lehrway-api'
import { confirmAction } from '@/composables/useConfirm'

const navigation = vi.hoisted(() => ({ replace: vi.fn(), leave: vi.fn() }))
vi.mock('vue-router', () => ({ useRouter: () => navigation, onBeforeRouteLeave: (guard: unknown) => navigation.leave(guard) }))
vi.mock('@/services/lehrway-api', async importOriginal => ({ ...(await importOriginal<object>()), request: vi.fn() }))
vi.mock('@/services/auth', async importOriginal => ({ ...(await importOriginal<object>()), logout: vi.fn() }))
vi.mock('@/composables/useConfirm', () => ({ confirmAction: vi.fn() }))
const global = { stubs: { Navbar: true, Footer: true, RouterLink: { template: '<a><slot /></a>' } } }
const user = () => ({ id: 1, username: 'Kenan', email: 'kenan@example.test', rolle: 'admin' as const })
const clickText = async (wrapper: VueWrapper, text: string) => {
  const button = wrapper.findAll('button').find(b => b.text().includes(text))
  expect(button, text).toBeDefined()
  await button!.trigger('click')
}

beforeEach(() => {
  currentUser.value = user()
  vi.mocked(request).mockReset()
  vi.mocked(logout).mockReset()
  vi.mocked(confirmAction).mockReset()
  navigation.replace.mockReset()
  navigation.leave.mockReset()
})

describe('Profilseite', () => {
  async function page() {
    vi.mocked(request).mockResolvedValue({ profile: { ...user(), zuletzt_aktiv: null } })
    const wrapper = shallowMount(Profile, { global })
    await flushPromises()
    return wrapper
  }

  it('lädt das eigene Profil und speichert den Namen mit beiden Konfliktprüfungen', async () => {
    const wrapper = await page()
    expect(request).toHaveBeenCalledWith('/profil?expectedUserId=1')
    expect(wrapper.text()).toContain('Administrator')
    vi.mocked(request).mockResolvedValue({ profile: { ...user(), username: 'Neu', zuletzt_aktiv: null }, changed: true })
    await wrapper.get('#profile-username').setValue(' Neu ')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(request).toHaveBeenLastCalledWith('/profil', expect.objectContaining({ body: JSON.stringify({ username: 'Neu', expectedUsername: 'Kenan', expectedUserId: 1 }) }))
    expect(currentUser.value?.username).toBe('Neu')
    expect(wrapper.text()).toContain('wurde gespeichert')
  })

  it('Verwerfen stellt den gespeicherten Namen wieder her', async () => {
    const wrapper = await page()
    await wrapper.get('#profile-username').setValue('Entwurf')
    await clickText(wrapper, 'Verwerfen')
    expect((wrapper.get('#profile-username').element as HTMLInputElement).value).toBe('Kenan')
    expect(request).toHaveBeenCalledTimes(1)
  })

  it('Benutzerwechsel entfernt das zuvor geladene Profil', async () => {
    const wrapper = await page()
    currentUser.value = { ...user(), id: 2 }
    await nextTick()
    expect(wrapper.text()).toContain('Anmeldung hat sich geändert')
    expect(wrapper.find('#profile-username').exists()).toBe(false)
  })

  it('Logout kann abgebrochen werden und navigiert erst nach erfolgreichem Abmelden', async () => {
    const wrapper = await page()
    vi.mocked(confirmAction).mockResolvedValueOnce(false)
    await wrapper.get('.profile-logout-button').trigger('click')
    await flushPromises()
    expect(logout).not.toHaveBeenCalled()
    vi.mocked(confirmAction).mockResolvedValueOnce(true)
    vi.mocked(logout).mockResolvedValueOnce(undefined)
    await wrapper.get('.profile-logout-button').trigger('click')
    await flushPromises()
    expect(logout).toHaveBeenCalledTimes(1)
    expect(navigation.replace).toHaveBeenCalledWith('/')
  })

  it('Passwortspeicherung blockiert Navigation; erfolgreicher Wechsel führt zum Login', async () => {
    const wrapper = await page()
    wrapper.getComponent(PasswordChange).vm.$emit('busy-change', true)
    await nextTick()
    const guard = navigation.leave.mock.calls[0]![0]
    expect(guard()).toBe(false)
    wrapper.getComponent(PasswordChange).vm.$emit('changed')
    await flushPromises()
    expect(currentUser.value).toBeNull()
    expect(navigation.replace).toHaveBeenCalledWith({ path: '/', query: { passwordChanged: '1' } })
    expect(guard()).not.toBe(false)
  })
})

describe('Adminseite', () => {
  async function page() {
    vi.mocked(request).mockImplementation(async path => {
      if (path === '/me') return { user: user() } as any
      if (path === '/benutzer') return { users: [{ ...user(), zuletzt_aktiv: null }, { id: 2, username: 'Testkonto', email: 'test@example.test', rolle: 'user', zuletzt_aktiv: null }] } as any
      return { success: true } as any
    })
    const wrapper = shallowMount(Users, { global })
    await flushPromises()
    return wrapper
  }

  it('eigene Rolle ist gesperrt; fremde Rolle wird nach Bestätigung mit Identität gespeichert', async () => {
    const wrapper = await page()
    expect(wrapper.get('[aria-label="Rolle von Kenan"]').attributes('disabled')).toBeDefined()
    vi.mocked(confirmAction).mockResolvedValue(true)
    await wrapper.get('[aria-label="Rolle von Testkonto"]').setValue('admin')
    await flushPromises()
    expect(request).toHaveBeenCalledWith('/benutzer/2/rolle', expect.objectContaining({ method: 'PUT', body: JSON.stringify({ rolle: 'admin', expectedUserId: 1 }) }))
    expect(currentUser.value?.id).toBe(1)
  })

  it('geänderte Sitzung während des Dialogs verhindert die Rollenänderung', async () => {
    const wrapper = await page()
    let resolve!: (value: boolean) => void
    vi.mocked(confirmAction).mockImplementation(() => new Promise(r => { resolve = r }))
    await wrapper.get('[aria-label="Rolle von Testkonto"]').setValue('admin')
    vi.mocked(request).mockResolvedValue({ user: { ...user(), id: 3 } })
    resolve(true)
    await flushPromises()
    expect(vi.mocked(request).mock.calls.some(([path]) => path === '/benutzer/2/rolle')).toBe(false)
    expect(wrapper.text()).toContain('Anmeldung oder Berechtigung hat sich geändert')
  })

  it('neuer Benutzer wird angelegt und Passwortfeld anschließend geleert', async () => {
    const wrapper = await page()
    await wrapper.get('#new-username').setValue('Neu')
    await wrapper.get('#new-email').setValue('neu@example.test')
    await wrapper.get('#new-password').setValue('Eine Test-Passphrase!')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(request).toHaveBeenCalledWith('/benutzer', expect.objectContaining({ method: 'POST', body: expect.stringContaining('"expectedUserId":1') }))
    expect((wrapper.get('#new-password').element as HTMLInputElement).value).toBe('')
    expect(wrapper.text()).toContain('Benutzer wurde erstellt')
  })

  it('Benutzerlöschung verlangt Bestätigung und weist auf erhaltene Logs hin', async () => {
    const wrapper = await page()
    vi.mocked(confirmAction).mockResolvedValue(true)
    await wrapper.findAll('tbody .danger-button').at(-1)!.trigger('click')
    await flushPromises()
    expect(request).toHaveBeenCalledWith('/benutzer/2', expect.objectContaining({ method: 'DELETE' }))
    expect(wrapper.text()).toContain('Logs bleiben erhalten')
  })
})

describe('Logseite', () => {
  const entry = (id: string, scope: 'schuljahr' | 'global' | 'unbekannt') => ({ id, username: 'Test', description: 'Änderung ' + id, schoolYear: scope === 'schuljahr' ? 2026 : null, yearScope: scope, createdAt: '2027-01-01T12:00:00.000Z', before: [{ bezeichnung: 'Alt' }], after: [{ bezeichnung: 'Neu' }] })
  async function page() {
    vi.mocked(request).mockImplementation(async path => path === '/logs/filter-options'
      ? { usernames: ['Test'] } as any
      : { entries: [entry('3', 'schuljahr'), entry('2', 'global'), entry('1', 'unbekannt')], nextCursor: '1' } as any)
    const wrapper = shallowMount(Logs, { global })
    await flushPromises()
    return wrapper
  }

  it('zeigt gespeichertes Schuljahr, globale Änderungen und unbekannte alte Einträge korrekt an', async () => {
    const wrapper = await page()
    expect(wrapper.text()).toContain('Schuljahr 2026/27')
    expect(wrapper.text()).toContain('Jahrübergreifend')
    expect(wrapper.text()).toContain('Schuljahr nicht erfasst')
    expect(wrapper.text()).toContain('Name: Alt')
  })

  it('angewendete Filter werden beim Nachladen beibehalten', async () => {
    const wrapper = await page()
    await wrapper.get('#log-search').setValue('  Änderung  ')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    await clickText(wrapper, 'Weitere Änderungen laden')
    await flushPromises()
    const last = vi.mocked(request).mock.calls.at(-1)![0]
    const query = new URLSearchParams(last.split('?')[1])
    expect(query.get('q')).toBe('Änderung')
    expect(query.get('before')).toBe('1')
  })

  it('umgekehrter Datumsbereich wird vor dem API-Aufruf abgewiesen', async () => {
    const wrapper = await page()
    const calls = vi.mocked(request).mock.calls.length
    await wrapper.get('#log-from').setValue('2027-02-01')
    await wrapper.get('#log-to').setValue('2027-01-01')
    await wrapper.get('form').trigger('submit')
    expect(request).toHaveBeenCalledTimes(calls)
    expect(wrapper.text()).toContain('Enddatum darf nicht vor dem Startdatum')
  })

  it('bei Netzwerkfehler bleiben bereits geladene Einträge sichtbar', async () => {
    const wrapper = await page()
    vi.mocked(request).mockRejectedValue(new ApiError(503, 'Server nicht erreichbar.'))
    await clickText(wrapper, 'Weitere Änderungen laden')
    await flushPromises()
    expect(wrapper.text()).toContain('Änderung 3')
    expect(wrapper.text()).toContain('Server nicht erreichbar.')
  })
})

describe('Lehrgangsseite und Plananbindung', () => {
  async function page() {
    vi.mocked(request).mockImplementation(async (path, options) => {
      if (path === '/lehrgaenge') return [{ id: 1, bezeichnung: 'IMS', semesteranzahl: 6 }] as any
      if (path === '/lehrgaenge/1/module' && !options?.method) return [
        { id: 10, bezeichnung: 'M101', lehrjahr: 1, semester: 1, quartal: 1, quartal_span: 2, lektionen: 10, lehrgang_id: 1 },
        { id: 11, bezeichnung: 'm101', lehrjahr: 2, semester: 3, quartal: 2, quartal_span: 1, lektionen: 20, lehrgang_id: 1 },
      ] as any
      return { success: true, startQuarter: 3, quarterSpan: 2, lessons: 42 } as any
    })
    const wrapper = shallowMount(Courses, { global })
    await flushPromises()
    await wrapper.get('.list-button').trigger('click')
    return wrapper
  }

  it('gruppiert Modulnamen und berechnet absolute Quartale aus dem Lehrjahr', async () => {
    const wrapper = await page()
    const modules = wrapper.getComponent(CoursePlan).props('course').modules
    expect(modules).toHaveLength(1)
    expect(modules[0]!.fields.map(field => field.startQuarter)).toEqual([1, 6])
  })

  it.each([
    ['add-module', 'M200', '/lehrgaenge/1/module', 'POST'],
    ['rename-module', { moduleId: 10, name: 'Neu' }, '/lehrgang-module/10/name', 'PATCH'],
    ['add-field', { moduleName: 'M101', startQuarter: 5, endQuarter: 6 }, '/lehrgaenge/1/module', 'POST'],
    ['save-field', { fieldId: 10, startQuarter: 3, endQuarter: 4, lessons: 42 }, '/lehrgang-module/10/bereich', 'PATCH'],
    ['move-field', { fieldId: 10, startQuarter: 3 }, '/lehrgang-module/10/position', 'PATCH'],
    ['remove-field', 10, '/lehrgang-module/10', 'DELETE'],
  ] as const)('%s verwendet den passenden Endpunkt und lädt anschließend neu', async (event, payload, path, method) => {
    const wrapper = await page()
    vi.mocked(confirmAction).mockResolvedValue(true)
    wrapper.getComponent(CoursePlan).vm.$emit(event, payload as any)
    await flushPromises()
    expect(request).toHaveBeenCalledWith(path, expect.objectContaining({ method }))
    expect(wrapper.getComponent(CoursePlan).props('busy')).toBe(false)
  })

  it('Speicherfehler im Plan wird angezeigt und bestehende Daten werden erneut geladen', async () => {
    const wrapper = await page()
    vi.mocked(request).mockRejectedValueOnce(new ApiError(409, 'Quartale überschneiden sich.'))
    wrapper.getComponent(CoursePlan).vm.$emit('move-field', { fieldId: 10, startQuarter: 3 })
    await flushPromises()
    expect(wrapper.getComponent(CoursePlan).props('error')).toContain('überschneiden')
    expect(wrapper.getComponent(CoursePlan).props('course').modules).toHaveLength(1)
  })
})
