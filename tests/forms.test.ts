import { beforeEach, describe, expect, it, vi } from 'vitest'
import { reactive } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import Login from '@/pages/loginpage.vue'
import Register from '@/pages/registerpage.vue'
import Confirmation from '@/pages/emailbestaetigungpage.vue'
import PasswordChange from '@/components/PasswordChangeForm.vue'
import { ApiError, request } from '@/services/lehrway-api'
import { currentUser } from '@/services/auth'

const navigation = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))
const route = reactive({ path: '/', query: {} as Record<string, string>, hash: '' })
vi.mock('vue-router', () => ({ useRouter: () => navigation, useRoute: () => route }))
vi.mock('@/services/lehrway-api', async importOriginal => ({ ...(await importOriginal<object>()), request: vi.fn() }))
const global = { stubs: { Footer: true, RouterLink: { template: '<a><slot /></a>' } } }

beforeEach(() => {
  route.path = '/'; route.query = {}; route.hash = ''
  currentUser.value = null
  vi.mocked(request).mockReset()
  navigation.push.mockReset()
  navigation.replace.mockReset()
  navigation.push.mockResolvedValue(undefined)
  navigation.replace.mockResolvedValue(undefined)
})

describe('Login und Registrierung', () => {
  it('Login übernimmt nur gültige Sitzungsdaten und navigiert zur Homepage', async () => {
    const user = { id: 1, username: 'Test', email: 'test@example.test', rolle: 'user' }
    vi.mocked(request).mockResolvedValue({ success: true, user })
    const wrapper = mount(Login, { global })
    await wrapper.get('#login-email').setValue(user.email)
    await wrapper.get('#login-password').setValue('Passphrase!')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(currentUser.value).toEqual(user)
    expect(navigation.push).toHaveBeenCalledWith('/home')
  })

  it('429-Meldung bleibt sichtbar und führt nicht zu Navigation', async () => {
    vi.mocked(request).mockRejectedValue(new ApiError(429, 'Bitte 15 Minuten warten.', 'reference'))
    const wrapper = mount(Login, { global })
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('Bitte 15 Minuten warten.')
    expect(wrapper.text()).toContain('reference')
    expect(currentUser.value).toBeNull()
    expect(navigation.push).not.toHaveBeenCalled()
  })

  it('ungültige Erfolgsantwort wird nicht als Anmeldung akzeptiert', async () => {
    vi.mocked(request).mockResolvedValue({ success: true, user: { id: -1 } })
    const wrapper = mount(Login, { global })
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(navigation.push).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('keine gültige Anmeldebestätigung')
  })

  it('Registrierung prüft Passwortwiederholung vor dem API-Aufruf', async () => {
    const wrapper = mount(Register, { global })
    await wrapper.get('#register-password').setValue('Lange Passphrase!')
    await wrapper.get('#register-password-confirm').setValue('Anders')
    await wrapper.get('form').trigger('submit')
    expect(request).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('stimmen nicht überein')
  })

  it('Registrierung führt zum Bestätigungshinweis, ohne selbst eine Sitzung anzulegen', async () => {
    vi.mocked(request).mockResolvedValue({ success: true })
    const wrapper = mount(Register, { global })
    await wrapper.get('#register-username').setValue('Neu')
    await wrapper.get('#register-email').setValue('neu@example.test')
    await wrapper.get('#register-password').setValue('Lange Passphrase!')
    await wrapper.get('#register-password-confirm').setValue('Lange Passphrase!')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(navigation.push).toHaveBeenCalledWith({ path: '/', query: { registered: '1' } })
    expect(currentUser.value).toBeNull()
  })
})

describe('E-Mail-Bestätigung', () => {
  it('ohne Link ist nur erneutes Anfordern möglich', () => {
    const wrapper = mount(Confirmation, { global })
    expect(wrapper.find('#confirmation-password').exists()).toBe(false)
    expect(wrapper.find('#confirmation-email').exists()).toBe(true)
  })

  it('Link öffnet Formular, entfernt Token aus Adresse und bestätigt erst nach Eingabe', async () => {
    route.path = '/email-bestaetigen'; route.hash = '#' + 'a'.repeat(64)
    const wrapper = mount(Confirmation, { global })
    expect(request).not.toHaveBeenCalled()
    expect(navigation.replace).toHaveBeenCalledWith({ path: route.path, query: {}, hash: '' })
    vi.mocked(request).mockResolvedValue({ success: true })
    await wrapper.get('#confirmation-password').setValue('Lange Passphrase!')
    await wrapper.findAll('form')[0]!.trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('Deine E-Mail-Adresse ist bestätigt')
    expect(currentUser.value).toBeNull()
    expect(wrapper.find('#confirmation-password').exists()).toBe(false)
  })

  it('abgelaufener Link zeigt Fehlermeldung und ermöglicht erneutes Anfordern', async () => {
    route.hash = '#' + 'b'.repeat(64)
    vi.mocked(request).mockRejectedValue(new ApiError(400, 'Link abgelaufen.'))
    const wrapper = mount(Confirmation, { global })
    await wrapper.findAll('form')[0]!.trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('Link abgelaufen.')
    expect(wrapper.find('#confirmation-email').exists()).toBe(true)
  })

  it('erneute Anforderung verwendet eingegebene Kontoadresse', async () => {
    vi.mocked(request).mockResolvedValue({ success: true, message: 'Prüfe dein Postfach.' })
    const wrapper = mount(Confirmation, { global })
    await wrapper.get('#confirmation-email').setValue('pending@example.test')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(request).toHaveBeenCalledWith('/email-bestaetigung/anfordern', expect.objectContaining({ body: JSON.stringify({ email: 'pending@example.test' }) }))
    expect(wrapper.text()).toContain('Prüfe dein Postfach.')
  })
})

describe('Passwortänderungsformular', () => {
  async function fill(wrapper: ReturnType<typeof mount>, newPassword = 'Neue eigene Passphrase!') {
    await wrapper.get('#profile-current-password').setValue('Alte Passphrase!')
    await wrapper.get('#profile-new-password').setValue(newPassword)
    await wrapper.get('#profile-repeat-password').setValue(newPassword)
  }

  it('sperrt doppelte Anfragen und leert alle Felder nach Erfolg', async () => {
    let resolve!: (value: unknown) => void
    vi.mocked(request).mockImplementation(() => new Promise(r => { resolve = r }))
    const wrapper = mount(PasswordChange, { props: { userId: 7, disabled: false } })
    await fill(wrapper)
    await wrapper.get('form').trigger('submit')
    await wrapper.get('form').trigger('submit')
    expect(request).toHaveBeenCalledTimes(1)
    expect(request).toHaveBeenCalledWith('/profil/passwort', expect.objectContaining({ body: expect.stringContaining('"expectedUserId":7') }))
    resolve({ success: true })
    await flushPromises()
    expect(wrapper.emitted('changed')).toHaveLength(1)
    expect(wrapper.findAll('input').every(i => (i.element as HTMLInputElement).value === '')).toBe(true)
  })

  it('Bytegrenze wird vor dem Speichern geprüft', async () => {
    const wrapper = mount(PasswordChange, { props: { userId: 7, disabled: false } })
    await fill(wrapper, 'ä'.repeat(37))
    await wrapper.get('form').trigger('submit')
    expect(request).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('72 UTF-8-Bytes')
  })

  it('Fehler löscht das aktuelle Passwort und meldet keinen Erfolg', async () => {
    vi.mocked(request).mockRejectedValue(new ApiError(400, 'Aktuelles Passwort falsch.'))
    const wrapper = mount(PasswordChange, { props: { userId: 7, disabled: false } })
    await fill(wrapper)
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect((wrapper.get('#profile-current-password').element as HTMLInputElement).value).toBe('')
    expect(wrapper.emitted('changed')).toBeUndefined()
    expect(wrapper.text()).toContain('Aktuelles Passwort falsch.')
  })
})
