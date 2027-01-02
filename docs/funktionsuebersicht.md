# Funktionsübersicht

Lehrway verbindet Wochenplanung, Lehrgangsverwaltung, Benutzerkonto und Änderungsverlauf. Diese Übersicht beschreibt die Bedienabläufe und wichtige Funktionen im Frontend.

- [Wochenplan und Klassen](#wochenplan-und-klassen)
- [Konfliktprüfung und Schultage](#konfliktprüfung-und-schultage)
- [Klassenbearbeitung und Labels](#klassenbearbeitung-und-labels)
- [Lehrgänge und Quartalsplanung](#lehrgänge-und-quartalsplanung)
- [Änderungsverlauf](#änderungsverlauf)
- [Anmeldung und E-Mail-Bestätigung](#anmeldung-und-e-mail-bestätigung)
- [Profil, Passwort und Darstellung](#profil-passwort-und-darstellung)
- [Benutzerverwaltung](#benutzerverwaltung)
- [Gemeinsame Komponenten und Dienste](#gemeinsame-komponenten-und-dienste)

## Wochenplan und Klassen

Der Wochenplan zeigt Klassen eines Schuljahrs mit Schultagen, Labels und Raumkapazitäten. Über die Suche lässt sich die Klassenauswahl eingrenzen. Der Schuljahreswechsel beginnt bei 2026/27.

### Wichtige Funktionen in `homepage.vue`

| Funktion | Aufgabe |
| --- | --- |
| `loadData()`, `refreshData()` | Planungsdaten laden beziehungsweise die Ansicht vollständig aktualisieren |
| `loadLabels()`, `fetchLabels()` | Label-Zuordnungen laden und für die Anzeige prüfen |
| `changeSchoolYear(direction)` | Schuljahr wechseln und die passende Planung laden |
| `selectClass(id)`, `closeClassEditor()` | Bearbeitung einer Klasse öffnen und schliessen |
| `createClass()`, `renameClass(value)`, `deleteClass()` | Klassen nach Eingabeprüfung beziehungsweise Bestätigung verwalten |
| `toggleSchoolDay(classId, day)` | Einen Schultag hinzufügen oder entfernen |
| `changeCapacity(day, amount)` | Raumkapazität ändern; der berechnete Wert bleibt mindestens null |
| `addRule(otherId)`, `removeRule(ruleId)` | Konfliktregeln speichern oder entfernen |
| `changeClassLimit(value)` | Anzahl sichtbarer Klassen ändern |
| `toggleClassViews()` | Klassenliste und Wochenansicht gemeinsam erweitern oder einklappen |
| `changeFavorite(id)` | Den Favoritenstatus der ausgewählten Klasse ändern |
| `copyPreviousYear()`, `resetSchoolYear()` | Planung nach Bestätigung aus dem Vorjahr übernehmen beziehungsweise zurücksetzen |
| `saveChange(operation, setError)` | Speicherzustand verwalten, Änderung ausführen und Daten neu laden |

Der Ladezeitpunkt wird erst nach vollständig geladenen Planungsdaten und Labels aktualisiert. Fehler beim Neuladen sollen den zuletzt vollständig geladenen Plan nicht durch eine unvollständige Ansicht ersetzen.

### Begrenzte Ansicht und Favoriten

[useClassVisibility.ts](../src/composables/useClassVisibility.ts) verwaltet die gemeinsame Ansicht für Klassenliste und Wochenplan:

- Die Anzahl sichtbarer Klassen kann als positive ganze Zahl eingegeben werden.
- Das Mengenlimit wird im jeweiligen Browser gespeichert.
- Favoriten werden pro Benutzer und Schuljahr über die API gespeichert und stehen in beiden Ansichten vorne.
- Das Limit kann nicht unter die Anzahl vorhandener Favoriten gesetzt werden. Für weitere Favoriten muss ein Platz frei sein oder das Limit erhöht werden.
- Suche und Erweiterung ändern die Darstellung, nicht die vollständigen Planungsdaten.
- Antworten eines vorherigen Schuljahrs oder Kontos werden nicht in die neue Ansicht übernommen.

[Wochenplanseite](../src/pages/homepage.vue) · [Klassenliste](../src/components/ClassList.vue)

## Konfliktprüfung und Schultage

### Wichtige Funktionen in `WeeklySchedule.vue`

| Funktion | Aufgabe |
| --- | --- |
| `hasSchool(klasse, day)` | Prüfen, ob eine Klasse am gewählten Tag Unterricht hat |
| `getUsedRooms(day)`, `getRoomCapacity(day)` | Raumverbrauch und verfügbare Räume ermitteln |
| `getMissingRooms(day)` | Fehlende Räume berechnen |
| `getConflictingClasses(klasse, day)` | Betroffene andere Klassen anhand der Regeln ermitteln |
| `getCellConflicts(klasse, day)` | Konflikte für eine bestehende Belegung oder eine mögliche Aktivierung zusammenstellen |
| `handleSchoolDayClick(klasse, day)` | Bei Konflikten nachfragen und anschliessend die Schultagaktion melden |
| `handleDirectSchoolDayClick(classId, day)` | Schultagaktion ohne Konfliktdialog melden |

### Beispiel: Eine weitere Klasse am Dienstag einplanen

Sind bereits vier von vier Räumen belegt, besteht noch keine Unterdeckung. Für das leere Dienstagsfeld einer weiteren Klasse rechnet Lehrway jedoch mit fünf belegten Räumen. Das Feld wird gelb. Betroffene Klassenregeln erscheinen ebenfalls im Dialog.

| Feld | Aktion |
| --- | --- |
| Grau mit `–` | Schultag direkt aktivieren |
| Grün mit **Schule** | Schultag direkt entfernen |
| Gelbe Hälfte mit `–` | Mögliche Konflikte ansehen und Aktivierung bestätigen |
| Rote Hälfte mit **Schule** | Bestehende Konflikte ansehen und Entfernen bestätigen |
| Zweite Hälfte mit `+` oder `−` | Schultag ohne Dialog direkt aktivieren oder entfernen |

Die Vorschau zählt eine noch nicht eingeplante Klasse zusätzlich:

```ts
const active = hasSchool(klasse, day)
const used = getUsedRooms(day) + (active ? 0 : 1)
const missing = Math.max(0, used - getRoomCapacity(day))
```

Auch ausgeblendete Klassen zählen mit. Die Begrenzung der Ansicht verändert deshalb die Konfliktberechnung nicht.

[Wochenansicht](../src/components/WeeklySchedule.vue)

## Klassenbearbeitung und Labels

Die Klassenbearbeitung öffnet sich als Seitenleiste. Dort können Name, Labels und Konfliktregeln bearbeitet werden. Die Auswahl einer Regelklasse schliesst die Klasse selbst und bereits zugeordnete Klassen aus.

Die Seitenleiste verwaltet Fokus und Schliessen. Während einer blockierenden Speicheraktion wird sie nicht einfach geschlossen. Nach dem Schliessen kehrt der Fokus zum vorherigen Element zurück.

### Gemeinsame Labels

1. Ein vorhandenes Label suchen oder ein neues erstellen.
2. `saveAssignment()` in `ClassLabels.vue` speichert die Zuordnung.
3. Die Wochenplanseite übernimmt das Label in die Klassenanzeige.
4. Farbe und Name gehören zum gemeinsamen Label. Änderungen gelten deshalb für alle zugeordneten Klassen.
5. Das Entfernen aus einer Klasse löst nur diese Zuordnung. Das Löschen des gemeinsamen Labels entfernt das Label samt Zuordnungen nach Bestätigung.

Beim Umbenennen wird auch der bisherige Name geprüft. So wird ein zwischenzeitlich geänderter Stand nicht unbemerkt überschrieben. Die Farbwahl bietet Vorgaben und eine eigene Farbe mit passender Textfarbe.

[Klasseneditor](../src/components/ClassEditor.vue) · [Seitenleiste](../src/components/ClassEditorDrawer.vue) · [Labels](../src/components/ClassLabels.vue) · [Löschsteuerung](../src/components/LabelDeleteControl.vue)

## Lehrgänge und Quartalsplanung

### Wichtige Funktionen in `lehrgangpage.vue`

| Funktion | Aufgabe |
| --- | --- |
| `loadCourses()`, `selectCourse(id)` | Lehrgänge und Module laden und den Bearbeitungsbereich vorbereiten |
| `createCourse()`, `renameCourse()`, `deleteCourse()` | Lehrgänge mit Name und Semesterzahl verwalten |
| `addModule(name)`, `renameModule(update)`, `removeModule(module)` | Modulgruppen anlegen, umbenennen und entfernen |
| `addField(field)`, `saveField(update)`, `removeField(fieldId)` | Quartalsbereiche und Lektionen speichern oder entfernen |
| `moveField(move)` | Eine gültige Verschiebung speichern |
| `savePlanChange(operation)` | Änderung ausführen, Speicherzustand verwalten und Plan neu laden |
| `toDBQuarter(quarter)` | Fortlaufende Quartale in Lehrjahr, Semester und Quartal umrechnen |

`CoursePlan.vue` prüft Bereiche und Überschneidungen und verarbeitet Auswahl und Verschiebung. `CourseFieldEditor.vue` prüft beim Speichern die Quartalsgrenzen und Lektionen.

### Beispiel: Ein Modul über mehrere Quartale planen

Ein Lehrgang mit sechs Semestern zeigt zwölf Quartale. Für ein Modul kann ein zusammenhängender Bereich ausgewählt werden. Bereits belegte Quartale desselben Moduls dürfen nicht überlappt werden. Beim Verschieben muss die gesamte Länge am Ziel Platz haben. Erst eine gültige Aktion wird an die API weitergegeben.

[Lehrgangsseite](../src/pages/lehrgangpage.vue) · [Lehrplan](../src/components/CoursePlan.vue) · [Feldeditor](../src/components/CourseFieldEditor.vue)

## Änderungsverlauf

Die Logseite zeigt Benutzer, Beschreibung und Zeitpunkt einer Änderung. Vorher-Nachher-Daten und Schuljahrbezug werden angezeigt, soweit sie für den Eintrag gespeichert sind.

| Funktion in `logpage.vue` | Aufgabe |
| --- | --- |
| `queryFor(filters, next)` | Filter und Zeitraum prüfen und Anfrageparameter erstellen |
| `loadUsers()` | Benutzerauswahl laden |
| `load(filters, more)` | Einträge laden oder eine weitere Seite anhängen |
| `applyFilters()`, `resetFilters()` | Eingaben anwenden beziehungsweise Filter zurücksetzen |
| `refresh()` | Liste mit den angewendeten Filtern aktualisieren |

Noch nicht angewendete Formulareingaben verändern das Nachladen nicht. Eine Datumsobergrenze umfasst den gesamten ausgewählten Endtag.

[Logseite](../src/pages/logpage.vue)

## Anmeldung und E-Mail-Bestätigung

1. Registrierung mit eindeutigem Anzeigenamen, E-Mail und Passwort.
2. Das Konto bleibt zunächst unbestätigt. Es wird noch keine Sitzung angelegt.
3. Der Link aus der Bestätigungs-Mail öffnet `/email-bestaetigen`.
4. Die Bestätigung erfolgt erst mit dem Registrierungspasswort. Der Link gilt 24 Stunden und einmalig; nach erneutem Anfordern gilt nur der neueste Link.
5. Danach kann sich der Benutzer normal anmelden. Eine zusätzliche Freigabe durch einen Administrator ist für diesen Ablauf nicht nötig.

`handleLogin()` verarbeitet die Anmeldung. `handleRegister()` prüft unter anderem die Passwortwiederholung. Auf der Bestätigungsseite übernehmen `confirmEmail()` und `resend()` die Bestätigung beziehungsweise erneute Anforderung.

Zu viele falsche Loginversuche werden im Backend vorübergehend begrenzt. Die Oberfläche zeigt die Rückmeldung an. Diese Begrenzung ist unabhängig von der E-Mail-Bestätigung.

[Login](../src/pages/loginpage.vue) · [Registrierung](../src/pages/registerpage.vue) · [Bestätigung](../src/pages/emailbestaetigungpage.vue)

## Profil, Passwort und Darstellung

Der Profilbereich führt direkt zu `/profil`. `loadProfile()` lädt Kontoinformationen. `saveProfile()` speichert den Anzeigenamen mit Prüfung des ursprünglichen Kontos und bisherigen Namens. `discardChanges()` verwirft die Eingabe. `logout()` beendet die Sitzung nach Bestätigung.

Das Passwortformular verlangt das aktuelle Passwort und die Wiederholung des neuen Passworts. Die Regel verlangt mindestens acht Zeichen und höchstens 72 UTF-8-Bytes. Die Stärkeanzeige ist eine zusätzliche Orientierung. Nach erfolgreicher Änderung werden alle Sitzungen des Kontos beendet; danach ist eine neue Anmeldung nötig.

`theme.ts` lädt und speichert den Modus `light`, `dark` oder `system`. Bei Automatisch werden Änderungen der Geräteeinstellung übernommen. Fehlgeschlagenes Speichern stellt den vorherigen Modus wieder her. Beim erneuten Aktivieren des Fensters wird die Kontoeinstellung erneut geladen.

[Profil](../src/pages/profilpage.vue) · [Passwortformular](../src/components/PasswordChangeForm.vue) · [Darstellung](../src/services/theme.ts)

## Benutzerverwaltung

Administratoren können Benutzerkonten anlegen, Rollen ändern und Konten löschen. Der Router prüft den Seitenzugriff, das Backend zusätzlich jede geschützte Aktion. Die eigene Rolle und das eigene Konto sind in dieser Verwaltung vor entsprechenden Änderungen geschützt. Mindestens ein Administrator muss erhalten bleiben.

[Benutzerseite](../src/pages/benutzerpage.vue)

## Gemeinsame Komponenten und Dienste

| Bestandteil | Aufgabe |
| --- | --- |
| `confirmAction()` und `resolveConfirmation()` | Gemeinsame Rückfrage öffnen und die Entscheidung an den Aufrufer liefern |
| `SearchableSelect.vue` | Optionen suchen, auswählen und mit Tastatur oder Maus bedienen |
| `loadCurrentUser()`, `login()`, `logout()` | Benutzerzustand und Sitzung verwalten |
| `router.beforeEach()` | Geschützte Seiten ohne Sitzung und Adminseiten ohne Adminrolle abweisen |
| `request()` | Sitzungs-Cookie und App-Header senden, JSON auswerten und Fehler mit Request-ID aufbereiten |
| `json()` | HTTP-Methode und gegebenenfalls JSON-Body vorbereiten |
| `AppErrorNotice.vue` | Globale unerwartete Fehler verständlich anzeigen |

`UserMenu.vue` stellt heute den direkten Profillink dar. Die frühere Dropdown-Auswahl für Logs und Abmeldung entfällt. Logs stehen in der Hauptnavigation, die Abmeldung im Profil.

[API-Dienst](../src/services/lehrway-api.ts) · [Sitzungsdienst](../src/services/auth.ts) · [Bestätigungsdialog](../src/components/ConfirmDialog.vue) · [Testfunktionen](Testfunktion.md)

[Zurück zum README](../README.md)