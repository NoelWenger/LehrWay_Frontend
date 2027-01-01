<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { request, json } from '../services/lehrway-api'

import Navbar from '@/components/Navbar.vue'
import SearchableSelect from '@/components/SearchableSelect.vue'
import Footer from '@/components/Footer.vue'
import WeeklySchedule from '@/components/WeeklySchedule.vue'
import ClassEditor from '@/components/ClassEditor.vue'
import ClassList from '@/components/ClassList.vue'
import ClassEditorDrawer from '@/components/ClassEditorDrawer.vue'

import { confirmAction } from '@/composables/useConfirm'
import { currentUser } from '@/services/auth'
import { useClassVisibility } from '@/composables/useClassVisibility'

import type {
  ClassLabel,
  ClassRule,
  LabelColorChange,
  LabelRemoval,
  RoomCapacity,
  SchoolClass,
  Weekday,
} from '@/types/lehrway'

interface DBClass {
  id: number
  bezeichnung: string
  lehrgang_id: number | null
}

interface DBRoom {
  id: number
  wochentag: Weekday
  anzahl_raeume: number
}

interface DBRule {
  id: number
  klasse_a_id: number
  klasse_b_id: number
}

interface DBAssignment {
  klasse_id: number
  ressourcen_id: number
}

interface DBLehrgang {
  id: number
  bezeichnung: string
}

const classes = ref<SchoolClass[]>([])
const rules = ref<ClassRule[]>([])
const rooms = ref<RoomCapacity[]>([])
const courses = ref<DBLehrgang[]>([])
const labels = ref<ClassLabel[]>([])

const searchQuery = ref('')
const selectedClassId = ref<number | null>(null)
const showClassEditor = ref(false)

const loading = ref(false)
const lastLoadedAt = ref<number | null>(null)

let labelsRequest: Promise<boolean> | null = null

const saving = ref(false)
const labelSaving = ref(false)
const labelsLoading = ref(false)
const labelsReady = ref(false)

const yearMessage = ref('')
const apiError = ref('')
const classError = ref('')
const editError = ref('')
const labelLoadError = ref('')

const showCreateClass = ref(false)
const newClassName = ref('')
const selectedCourseId = ref<number | null>(null)

const currentStartYear = ref(2026)

const schoolYear = computed(() => {
  const year = currentStartYear.value

  return `${year}/${String(year + 1).slice(-2)}`
})

const busy = computed(
  () =>
    loading.value ||
    saving.value ||
    labelSaving.value ||
    labelsLoading.value ||
    favoritesLoading.value ||
    favoritesSaving.value,
)

const selectedClass = computed(
  () =>
    classes.value.find(
      klasse => klasse.id === selectedClassId.value,
    ) ?? null,
)

const selectedLabels = computed(() =>
  labels.value.filter(
    label => label.klasse_id === selectedClassId.value,
  ),
)

const filteredClasses = computed(() => {
  const search = searchQuery.value.trim().toLowerCase()

  return classes.value.filter(
    klasse => klasse.name.toLowerCase().includes(search),
  )
})

const searchingClasses = computed(
  () => searchQuery.value.trim().length > 0,
)

const classPreferenceKey = computed(
  () =>
    'lehrway:class-list-limit:' +
    (currentUser.value?.id ?? 'guest'),
)

const {
  limit: classLimit,
  expanded: classesExpanded,
  visibleClasses,
  hiddenClassCount,
  favoriteIds,
  favoritesLoading,
  favoritesSaving,
  favoritesReady,
  favoritesError,
  setLimit,
  toggleExpanded,
  loadFavorites,
  toggleFavorite,
} = useClassVisibility(
  filteredClasses,
  classPreferenceKey,
  schoolYear,
  searchingClasses,
)

function changeClassLimit(value: number) {
  if (!busy.value) {
    setLimit(value)
  }
}

function toggleClassViews() {
  if (!busy.value) {
    toggleExpanded()
  }
}

async function changeFavorite(id: number) {
  if (!busy.value) {
    await toggleFavorite(id)
  }
}

function getError(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Ein unbekannter Fehler ist aufgetreten.'
}

function normalizeColor(value: unknown) {
  return typeof value === 'string' &&
  /^#[0-9a-fA-F]{6}$/.test(value)
    ? value.toLowerCase()
    : '#0d6efd'
}

// Labels laden
function loadLabels(): Promise<boolean> {
  if (labelsRequest) return labelsRequest

  labelsRequest = fetchLabels().finally(() => {
    labelsRequest = null
  })

  return labelsRequest
}

async function fetchLabels(): Promise<boolean> {
  labelsLoading.value = true
  labelLoadError.value = ''

  try {
    const rows = await request<ClassLabel[]>('/klasse-labels')

    if (!Array.isArray(rows)) {
      throw new Error(
        'Die API hat keine Label-Liste zurückgegeben.',
      )
    }

    const result = new Map<string, ClassLabel>()

    for (const row of rows) {
      const classId = Number(row.klasse_id)
      const labelId = Number(row.label_id)

      if (
        !Number.isSafeInteger(classId) ||
        classId <= 0 ||
        !Number.isSafeInteger(labelId) ||
        labelId <= 0 ||
        typeof row.name !== 'string'
      ) {
        throw new Error(
          'Die API hat ungültige Label-Daten zurückgegeben.',
        )
      }

      result.set(`${classId}:${labelId}`, {
        klasse_id: classId,
        label_id: labelId,
        name: row.name,
        farbe: normalizeColor(row.farbe),
      })
    }

    labels.value = [...result.values()]
    labelsReady.value = true

    return true
  } catch (error) {
    labelsReady.value = false
    labelLoadError.value = getError(error)

    return false
  } finally {
    labelsLoading.value = false
  }
}

// Wochenplan laden
async function loadData() {
  if (loading.value) return

  loading.value = true
  apiError.value = ''

  let labelRequest: Promise<boolean> | null = null
  let planLoaded = false

  try {
    labelRequest = loadLabels()

    const yearParam = `?year=${currentStartYear.value}`

    const [
      dbClasses,
      dbRooms,
      dbRules,
      assignments,
      dbCourses,
    ] = await Promise.all([
      request<DBClass[]>(`/klassen${yearParam}`),
      request<DBRoom[]>(`/ressourcen${yearParam}`),
      request<DBRule[]>(`/regeln${yearParam}`),
      request<DBAssignment[]>(
        `/klasse-ressourcen${yearParam}`,
      ),
      request<DBLehrgang[]>('/lehrgaenge'),
    ])

    courses.value = dbCourses.map(course => ({
      id: Number(course.id),
      bezeichnung: course.bezeichnung,
    }))

    rooms.value = dbRooms.map(room => ({
      id: Number(room.id),
      day: room.wochentag,
      capacity: Number(room.anzahl_raeume),
    }))

    classes.value = dbClasses.map(klasse => ({
      id: Number(klasse.id),
      name: klasse.bezeichnung,

      lehrgang_id:
        klasse.lehrgang_id == null
          ? null
          : Number(klasse.lehrgang_id),

      schoolDays: dbRooms
        .filter(room =>
          assignments.some(
            assignment =>
              Number(assignment.klasse_id) ===
              Number(klasse.id) &&
              Number(assignment.ressourcen_id) ===
              Number(room.id),
          ),
        )
        .map(room => room.wochentag),
    }))

    rules.value = dbRules.map(rule => ({
      id: Number(rule.id),
      classAId: Number(rule.klasse_a_id),
      classBId: Number(rule.klasse_b_id),
    }))

    if (
      selectedClassId.value !== null &&
      !classes.value.some(
        klasse => klasse.id === selectedClassId.value,
      )
    ) {
      selectedClassId.value = null
      showClassEditor.value = false
    }

    planLoaded = true
  } catch (error) {
    apiError.value = getError(error)
  } finally {
    try {
      const labelsLoaded = labelRequest
        ? await labelRequest
        : false

      const favoritesLoaded = planLoaded
        ? await loadFavorites()
        : false

      if (
        planLoaded &&
        labelsLoaded &&
        favoritesLoaded
      ) {
        lastLoadedAt.value = Date.now()
      }
    } finally {
      loading.value = false
    }
  }
}

async function refreshData() {
  if (busy.value) return

  await loadData()
}

async function saveChange(
  operation: () => Promise<void>,
  setError: (message: string) => void,
) {
  if (busy.value) return

  saving.value = true
  setError('')

  try {
    await operation()
    await loadData()
  } catch (error) {
    setError(getError(error))
  } finally {
    saving.value = false
  }
}

// Klassenbearbeitung
function selectClass(id: number) {
  if (busy.value) return

  selectedClassId.value = id
  editError.value = ''
  showClassEditor.value = true
}

function closeClassEditor() {
  if (busy.value) return

  showClassEditor.value = false
}

// Klassen verwalten
async function createClass() {
  const name = newClassName.value.trim()
  classError.value = ''

  if (!name || Array.from(name).length > 50) {
    classError.value =
      'Bitte einen Klassennamen mit 1 bis 50 Zeichen eingeben.'
    return
  }

  const courseId = selectedCourseId.value

  if (courseId === null) {
    classError.value = 'Bitte einen Lehrgang auswählen.'
    return
  }

  await saveChange(
    async () => {
      await request(
        '/klassen',
        json('POST', {
          bezeichnung: name,
          lehrgang_id: courseId,
          anzahl_schultage_woche: 0,
          year: currentStartYear.value,
        }),
      )

      newClassName.value = ''
      selectedCourseId.value = null
      showCreateClass.value = false
    },
    message => {
      classError.value = message
    },
  )
}

function cancelCreateClass() {
  if (busy.value) return

  showCreateClass.value = false
  newClassName.value = ''
  selectedCourseId.value = null
  classError.value = ''
}

async function renameClass(value: string) {
  const klasse = selectedClass.value

  if (!klasse || busy.value) return

  const name = value.trim()
  editError.value = ''

  if (!name || Array.from(name).length > 50) {
    editError.value =
      'Bitte einen Klassennamen mit 1 bis 50 Zeichen eingeben.'
    return
  }

  await saveChange(
    async () => {
      await request(
        `/klassen/${klasse.id}`,
        json('PUT', {
          bezeichnung: name,
        }),
      )

      klasse.name = name
    },
    message => {
      editError.value = message
    },
  )
}

async function deleteClass() {
  const klasse = selectedClass.value

  if (!klasse || busy.value) return

  const confirmed = await confirmAction({
    title: 'Klasse löschen?',
    message:
      `Möchtest du die Klasse „${klasse.name}“ wirklich löschen? ` +
      'Ihre Module und Zuordnungen werden ebenfalls entfernt.',
    confirmLabel: 'Klasse löschen',
    tone: 'danger',
  })

  if (!confirmed) return

  await saveChange(
    async () => {
      await request(
        `/klassen/${klasse.id}`,
        json('DELETE'),
      )

      classes.value = classes.value.filter(
        entry => entry.id !== klasse.id,
      )

      labels.value = labels.value.filter(
        label => label.klasse_id !== klasse.id,
      )

      selectedClassId.value = null
      showClassEditor.value = false
    },
    message => {
      editError.value = message
      apiError.value = message
    },
  )
}

// Schultage und Räume
async function toggleSchoolDay(
  classId: number,
  day: Weekday,
) {
  const klasse = classes.value.find(
    entry => entry.id === classId,
  )

  const room = rooms.value.find(
    entry => entry.day === day,
  )

  if (!klasse || busy.value) return

  if (!room) {
    apiError.value = `Keine Ressource für ${day} gefunden.`
    return
  }

  const assigned = klasse.schoolDays.includes(day)

  await saveChange(
    async () => {
      if (assigned) {
        await request(
          `/klasse-ressourcen/${classId}/${room.id}`,
          json('DELETE'),
        )
      } else {
        await request(
          '/klasse-ressourcen',
          json('POST', {
            klasse_id: classId,
            ressourcen_id: room.id,
          }),
        )
      }
    },
    message => {
      apiError.value = message
    },
  )
}

async function changeCapacity(
  day: Weekday,
  amount: number,
) {
  const room = rooms.value.find(
    entry => entry.day === day,
  )

  if (!room || busy.value) return

  await saveChange(
    async () => {
      await request(
        `/ressourcen/${room.id}`,
        json('PUT', {
          anzahl_raeume: Math.max(
            0,
            room.capacity + amount,
          ),
        }),
      )
    },
    message => {
      apiError.value = message
    },
  )
}

// Konfliktregeln
async function addRule(otherId: number) {
  const klasse = selectedClass.value

  if (!klasse || busy.value) return

  await saveChange(
    async () => {
      await request(
        '/regeln',
        json('POST', {
          klasse_a_id: klasse.id,
          klasse_b_id: otherId,
        }),
      )
    },
    message => {
      editError.value = message
      apiError.value = message
    },
  )
}

async function removeRule(ruleId: number) {
  await saveChange(
    async () => {
      await request(
        `/regeln/${ruleId}`,
        json('DELETE'),
      )
    },
    message => {
      editError.value = message
      apiError.value = message
    },
  )
}

// Labeländerungen
function onLabelSaved(assignment: ClassLabel) {
  for (const label of labels.value) {
    if (label.label_id === assignment.label_id) {
      label.name = assignment.name
      label.farbe = assignment.farbe
    }
  }

  labels.value = labels.value.filter(
    label =>
      label.klasse_id !== assignment.klasse_id ||
      label.label_id !== assignment.label_id,
  )

  labels.value.push(assignment)
}

function onLabelColorChanged(change: LabelColorChange) {
  for (const label of labels.value) {
    if (label.label_id === change.label_id) {
      label.farbe = normalizeColor(change.farbe)
    }
  }
}

function onLabelRemoved(removal: LabelRemoval) {
  labels.value = labels.value.filter(
    label =>
      label.klasse_id !== removal.klasse_id ||
      label.label_id !== removal.label_id,
  )
}

// Schuljahr wechseln und kopieren
async function changeSchoolYear(direction: number) {
  if (busy.value) return

  const nextYear = currentStartYear.value + direction

  if (nextYear < 2000 || nextYear > 2036) return

  yearMessage.value = ''
  currentStartYear.value = nextYear

  await loadData()
}

async function copyPreviousYear() {
  if (busy.value || classes.value.length > 0) return

  yearMessage.value = ''

  const year = currentStartYear.value

  const confirmed = await confirmAction({
    title: 'Klassen aus dem Vorjahr übernehmen?',
    context: schoolYear.value,
    message:
      'Die Klassen, Module, Labels, Schultage und Konfliktregeln ' +
      'des direkten Vorjahrs werden übernommen.',
    confirmLabel: 'Übernehmen',
    cancelLabel: 'Abbrechen',
  })

  if (
    !confirmed ||
    busy.value ||
    currentStartYear.value !== year
  ) {
    return
  }

  await saveChange(
    async () => {
      await request(
        '/schuljahre/aus-vorjahr-kopieren',
        json('POST', { year }),
      )
    },
    message => {
      apiError.value = message
    },
  )
}

// Schuljahr zurücksetzen
async function resetSchoolYear() {
  if (
    busy.value ||
    currentStartYear.value < 2027 ||
    classes.value.length === 0
  ) {
    return
  }

  const year = currentStartYear.value
  const expectedUserId = currentUser.value?.id
  const yearLabel = schoolYear.value

  saving.value = true
  apiError.value = ''
  yearMessage.value = ''

  try {
    const confirmed = await confirmAction({
      title: 'Schuljahr zurücksetzen?',
      context: yearLabel,
      message:
        'Alle Klassen dieses Schuljahrs werden mit ihren Modulen, ' +
        'Labelzuordnungen, Schultagen und Konfliktregeln gelöscht – ' +
        'auch nachträglich hinzugefügte Klassen. ' +
        'Raumkapazitäten und bestehende Logs bleiben erhalten. ' +
        'Danach kannst du den aktuellen Stand des direkten ' +
        'Vorjahrs erneut übernehmen.',
      confirmLabel: 'Schuljahr zurücksetzen',
      tone: 'danger',
    })

    if (!confirmed) return

    await request(
      '/schuljahre/zuruecksetzen',
      json('POST', {
        year,
        expectedUserId,
      }),
    )

    selectedClassId.value = null
    showClassEditor.value = false
    showCreateClass.value = false
    newClassName.value = ''
    selectedCourseId.value = null
    searchQuery.value = ''

    await loadData()

    yearMessage.value =
      `Schuljahr ${yearLabel} zurückgesetzt.`
  } catch (error) {
    apiError.value = getError(error)
  } finally {
    saving.value = false
  }
}

onMounted(loadData)
</script>

<template>
  <div class="page-shell page-home">
    <Navbar />

    <div class="page-intro">
      <h1>Wochenübersicht</h1>
      <p>Plane Klassen, Schultage und verfügbare Räume.</p>
    </div>

    <main class="page-main">
      <p
        v-if="loading"
        class="status-message"
        role="status"
      >
        Daten werden geladen...
      </p>

      <p
        v-if="apiError"
        class="status-message error"
        role="alert"
      >
        {{ apiError }}
      </p>

      <aside class="panel">
        <h2>Klassen</h2>

        <button
          type="button"
          class="primary-button"
          :disabled="busy"
          @click="showCreateClass = true"
        >
          + Klasse erstellen
        </button>

        <form
          v-if="showCreateClass"
          class="form-stack"
          @submit.prevent="createClass"
        >
          <input
            v-model="newClassName"
            type="text"
            placeholder="Klassenname"
            maxlength="50"
            :disabled="busy"
            required
          >

          <SearchableSelect
            id="new-class-course"
            v-model="selectedCourseId"
            placeholder="Lehrgang auswählen"
            :disabled="busy"
            :options="courses.map(course => ({
              value: course.id,
              label: course.bezeichnung,
            }))"
          />

          <button
            type="submit"
            class="primary-button"
            :disabled="busy"
          >
            Erstellen
          </button>

          <button
            type="button"
            :disabled="busy"
            @click="cancelCreateClass"
          >
            Abbrechen
          </button>

          <p
            v-if="classError"
            class="error"
            role="alert"
          >
            {{ classError }}
          </p>
        </form>

        <input
          v-model="searchQuery"
          type="search"
          class="search-input"
          placeholder="Klassen suchen"
          aria-label="Klassen suchen"
        >

        <ClassList
          :classes="visibleClasses"
          :total-count="filteredClasses.length"
          :selected-class-id="selectedClassId"
          :disabled="busy"
          :searching="searchingClasses"
          :limit="classLimit"
          :expanded="classesExpanded"
          :hidden-class-count="hiddenClassCount"
          :favorite-ids="favoriteIds"
          :favorites-ready="favoritesReady"
          @select="selectClass"
          @change-limit="changeClassLimit"
          @toggle-expanded="toggleClassViews"
          @toggle-favorite="changeFavorite"
        />

        <p
          v-if="favoritesLoading || favoritesSaving"
          class="status-message"
          role="status"
        >
          {{
            favoritesSaving
              ? 'Favorit wird gespeichert...'
              : 'Favoriten werden geladen...'
          }}
        </p>

        <p
          v-if="favoritesError"
          class="status-message error"
          role="alert"
        >
          {{ favoritesError }}
        </p>

        <p
          v-if="
            !loading &&
            classes.length > 0 &&
            filteredClasses.length === 0
          "
        >
          Keine Klassen gefunden.
        </p>

        <section
          v-if="
            !loading &&
            !apiError &&
            lastLoadedAt !== null &&
            (
              currentStartYear >= 2027 ||
              classes.length === 0
            )
          "
          class="year-controls"
          aria-labelledby="year-controls-title"
        >
          <h3 id="year-controls-title">
            Schuljahr {{ schoolYear }}
          </h3>

          <p
            v-if="yearMessage"
            class="year-controls-success"
            role="status"
          >
            <span aria-hidden="true">✓</span>
            <span>{{ yearMessage }}</span>
          </p>

          <p class="year-controls-note">
            {{
              classes.length === 0
                ? 'Noch keine Klassen vorhanden. Du kannst den Stand des Vorjahrs übernehmen.'
                : 'Setzt die Klassenplanung dieses Schuljahrs zurück. Die Raumkapazitäten bleiben erhalten.'
            }}
          </p>

          <button
            v-if="classes.length === 0"
            type="button"
            class="year-controls-button"
            :disabled="busy"
            @click="copyPreviousYear"
          >
            Vorjahr übernehmen
          </button>

          <button
            v-if="
              currentStartYear >= 2027 &&
              classes.length > 0
            "
            type="button"
            class="year-controls-button year-controls-reset"
            :disabled="busy"
            @click="resetSchoolYear"
          >
            Schuljahr zurücksetzen
          </button>
        </section>
      </aside>

      <WeeklySchedule
        class="panel"
        :classes="classes"
        :displayed-classes="visibleClasses"
        :classes-expanded="classesExpanded"
        :hidden-class-count="hiddenClassCount"
        :searching="searchingClasses"
        :rules="rules"
        :rooms="rooms"
        :labels="labels"
        :selected-class-id="selectedClassId"
        :school-year="schoolYear"
        :busy="busy"
        :loading="loading"
        :last-loaded-at="lastLoadedAt"
        :refresh-error="apiError || labelLoadError"
        :can-go-next-year="currentStartYear < 2036"
        @refresh="refreshData"
        @toggle-day="toggleSchoolDay"
        @change-capacity="changeCapacity"
        @change-year="changeSchoolYear"
        @toggle-class-views="toggleClassViews"
      />
    </main>

    <ClassEditorDrawer
      :open="showClassEditor && selectedClass !== null"
      :busy="busy"
      @close="closeClassEditor"
    >
      <ClassEditor
        v-if="selectedClass"
        class="class-editor"
        :school-class="selectedClass"
        :classes="classes"
        :rules="rules"
        :labels="selectedLabels"
        :busy="busy"
        :error="editError"
        :labels-loading="labelsLoading"
        :labels-ready="labelsReady"
        :label-load-error="labelLoadError"
        @rename="renameClass"
        @delete="deleteClass"
        @add-rule="addRule"
        @remove-rule="removeRule"
        @reload-labels="loadLabels"
        @label-busy="labelSaving = $event"
        @label-saved="onLabelSaved"
        @label-color-changed="onLabelColorChanged"
        @label-removed="onLabelRemoved"
      />
    </ClassEditorDrawer>

    <Footer />
  </div>
</template>
