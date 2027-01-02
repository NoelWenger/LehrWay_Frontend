import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import {
  flushPromises,
  mount,
} from '@vue/test-utils'

import { currentUser } from '@/services/auth'
import { ApiError, request } from '@/services/lehrway-api'
import ThemeSettings from '@/components/ThemeSettings.vue'

import {
  initializeTheme,
  reloadTheme,
  saveTheme,
  themeMode,
  resolvedTheme,
  themeReady,
  themeSaving,
  themeError,
  themeOwner,
} from '@/services/theme'

vi.mock('@/services/lehrway-api', async original => ({
  ...(await original<object>()),
  request: vi.fn(),
}))

const user = (id = 1) => ({
  id,
  username: 'Test',
  email: 'test@example.test',
  rolle: 'user' as const,
})

let cleanup = () => {}

let media: {
  matches: boolean
  addEventListener: ReturnType<typeof vi.fn>
  removeEventListener: ReturnType<typeof vi.fn>
}

let listeners: Set<() => void>

beforeEach(() => {
  vi.mocked(request).mockReset()

  vi.mocked(request).mockResolvedValue({
    userId: 1,
    mode: 'system',
  })

  currentUser.value = user()
  listeners = new Set()

  media = {
    matches: false,

    addEventListener: vi.fn(
      (_name: string, listener: () => void) =>
        listeners.add(listener),
    ),

    removeEventListener: vi.fn(
      (_name: string, listener: () => void) =>
        listeners.delete(listener),
    ),
  }

  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => media as unknown as MediaQueryList),
  )
})

afterEach(() => {
  cleanup()
  currentUser.value = null
})

async function start() {
  cleanup = initializeTheme()
  await flushPromises()
}

function system(dark: boolean) {
  media.matches = dark
  listeners.forEach(listener => listener())
}

describe('Darstellungsmodus', () => {
  it('lädt die Kontoeinstellung und aktualisiert HTML, Farbschema und Cache', async () => {
    vi.mocked(request).mockResolvedValue({
      userId: 1,
      mode: 'dark',
    })

    await start()

    expect(request).toHaveBeenCalledWith(
      '/profil/darstellung?expectedUserId=1',
      expect.anything(),
    )

    expect(themeMode.value).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(document.documentElement.style.colorScheme).toBe('dark')

    expect(
      JSON.parse(localStorage.getItem('lehrway.appearance')!),
    ).toEqual({
      userId: 1,
      mode: 'dark',
    })
  })

  it('Automatisch reagiert auf Gerätewechsel; explizit Hell bleibt hell', async () => {
    await start()

    system(true)
    expect(resolvedTheme.value).toBe('dark')

    system(false)
    expect(resolvedTheme.value).toBe('light')

    vi.mocked(request).mockResolvedValue({
      userId: 1,
      mode: 'light',
    })

    await saveTheme('light')

    system(true)

    expect(resolvedTheme.value).toBe('light')
    expect(themeMode.value).toBe('light')
  })

  it('zeigt eine Änderung sofort und bestätigt Speicherung erst nach API-Erfolg', async () => {
    await start()

    let resolve!: (value: unknown) => void

    vi.mocked(request).mockImplementationOnce(
      () => new Promise(r => {
        resolve = r
      }) as any,
    )

    const saving = saveTheme('dark')

    expect(themeMode.value).toBe('dark')
    expect(themeSaving.value).toBe(true)

    expect(
      JSON.parse(localStorage.getItem('lehrway.appearance')!).mode,
    ).toBe('system')

    expect(request).toHaveBeenLastCalledWith(
      '/profil/darstellung',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({
          mode: 'dark',
          expectedUserId: 1,
        }),
      }),
    )

    resolve({
      userId: 1,
      mode: 'dark',
    })

    await saving

    expect(themeSaving.value).toBe(false)

    expect(
      JSON.parse(localStorage.getItem('lehrway.appearance')!).mode,
    ).toBe('dark')
  })

  it('fehlgeschlagene Speicherung stellt den vorherigen Modus wieder her', async () => {
    await start()

    vi.mocked(request).mockRejectedValueOnce(
      new ApiError(500, 'Speichern fehlgeschlagen'),
    )

    await saveTheme('dark')

    expect(themeMode.value).toBe('system')
    expect(resolvedTheme.value).toBe('light')
    expect(themeError.value).toContain('Speichern fehlgeschlagen')
  })

  it('Ladefehler sperrt Änderungen und erlaubt erneutes Laden', async () => {
    vi.mocked(request).mockRejectedValueOnce(
      new ApiError(503, 'Nicht verfügbar'),
    )

    await start()

    expect(themeReady.value).toBe(false)

    const calls = vi.mocked(request).mock.calls.length

    await saveTheme('dark')

    expect(request).toHaveBeenCalledTimes(calls)

    await reloadTheme()

    expect(themeReady.value).toBe(true)
    expect(themeError.value).toBe('')
  })

  it('ignoriert eine verspätete Antwort nach Benutzerwechsel', async () => {
    let resolve!: (value: unknown) => void

    vi.mocked(request).mockImplementationOnce(
      () => new Promise(r => {
        resolve = r
      }) as any,
    )

    cleanup = initializeTheme()

    vi.mocked(request).mockResolvedValue({
      userId: 2,
      mode: 'light',
    })

    currentUser.value = user(2)

    await flushPromises()

    resolve({
      userId: 1,
      mode: 'dark',
    })

    await flushPromises()

    expect(themeOwner.value).toBe(2)
    expect(themeMode.value).toBe('light')
  })

  it('ignoriert eine verspätete Speicherung nach Benutzerwechsel', async () => {
    await start()

    let resolve!: (value: unknown) => void

    vi.mocked(request).mockImplementationOnce(
      () => new Promise(r => {
        resolve = r
      }) as any,
    )

    const saving = saveTheme('dark')

    vi.mocked(request).mockResolvedValue({
      userId: 2,
      mode: 'system',
    })

    currentUser.value = user(2)

    await flushPromises()

    resolve({
      userId: 1,
      mode: 'dark',
    })

    await saving

    expect(themeMode.value).toBe('system')

    expect(
      JSON.parse(localStorage.getItem('lehrway.appearance')!).userId,
    ).toBe(2)
  })

  it('Abmelden entfernt kontobezogenen Cache und verwendet die Geräteeinstellung', async () => {
    vi.mocked(request).mockResolvedValue({
      userId: 1,
      mode: 'dark',
    })

    await start()

    currentUser.value = null

    expect(themeOwner.value).toBeNull()
    expect(themeReady.value).toBe(false)
    expect(themeMode.value).toBe('system')
    expect(localStorage.getItem('lehrway.appearance')).toBeNull()
  })

  it('übernimmt bestätigte Änderungen anderer Tabs nur für das eigene Konto', async () => {
    await start()

    window.dispatchEvent(
      new StorageEvent('storage', {
        key: 'lehrway.appearance',
        newValue: JSON.stringify({
          userId: 2,
          mode: 'dark',
        }),
      }),
    )

    expect(themeMode.value).toBe('system')

    window.dispatchEvent(
      new StorageEvent('storage', {
        key: 'lehrway.appearance',
        newValue: JSON.stringify({
          userId: 1,
          mode: 'dark',
        }),
      }),
    )

    expect(themeMode.value).toBe('dark')
  })

  it('lädt beim erneuten Aktivieren des Fensters den Datenbankwert', async () => {
    await start()

    vi.spyOn(
      document,
      'hidden',
      'get',
    ).mockReturnValue(false)

    vi.mocked(request).mockResolvedValue({
      userId: 1,
      mode: 'dark',
    })

    window.dispatchEvent(new Event('focus'))

    await flushPromises()

    expect(themeMode.value).toBe('dark')
  })

  it('ungültige API-Antwort wird nicht angewendet', async () => {
    vi.mocked(request).mockResolvedValue({
      userId: 1,
      mode: 'unbekannt',
    })

    await start()

    expect(themeReady.value).toBe(false)
    expect(themeMode.value).toBe('system')
  })

  it('Profilsteuerung besitzt drei beschriftete Optionen und speichert die Auswahl', async () => {
    await start()

    const wrapper = mount(ThemeSettings, {
      props: {
        userId: 1,
        disabled: false,
      },
    })

    expect(
      wrapper.findAll('input[type="radio"]'),
    ).toHaveLength(3)

    vi.mocked(request).mockResolvedValue({
      userId: 1,
      mode: 'dark',
    })

    await wrapper.get('input[value="dark"]').setValue()
    await flushPromises()

    expect(wrapper.text()).toContain('Darstellung gespeichert')

    await wrapper.setProps({
      userId: 2,
    })

    expect(
      wrapper.get('fieldset').attributes('disabled'),
    ).toBeDefined()
  })
})
