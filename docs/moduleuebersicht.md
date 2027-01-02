# Modulübersicht

Die Dateien in `src/pages` setzen die Seiten zusammen. Komponenten in `src/components` stellen Inhalte dar und melden Benutzeraktionen zurück. Dienste in `src/services` verbinden das Frontend mit der API und verwalten gemeinsamen Zustand.

| Modul | Aufgabe | Code |
| --- | --- | --- |
| Wochenplan | Schuljahrdaten laden, Klassen verwalten und Änderungen speichern | [homepage.vue](../src/pages/homepage.vue) |
| Wochenansicht | Schultage und Räume darstellen sowie Konflikte berechnen | [WeeklySchedule.vue](../src/components/WeeklySchedule.vue) |
| Klassenansicht und Favoriten | Gemeinsame Begrenzung, Suche, Erweiterung und kontobezogene Favoriten | [useClassVisibility.ts](../src/composables/useClassVisibility.ts), [ClassList.vue](../src/components/ClassList.vue) |
| Klassenbearbeitung | Name, Labels und Konfliktregeln in der Seitenleiste bearbeiten | [ClassEditor.vue](../src/components/ClassEditor.vue), [ClassEditorDrawer.vue](../src/components/ClassEditorDrawer.vue) |
| Labels | Labels zuweisen, erstellen, umbenennen, löschen und Farben ändern | [ClassLabels.vue](../src/components/ClassLabels.vue), [LabelDeleteControl.vue](../src/components/LabelDeleteControl.vue), [LabelColorPicker.vue](../src/components/LabelColorPicker.vue) |
| Lehrgangsverwaltung | Lehrgänge laden, suchen, erstellen und bearbeiten | [lehrgangpage.vue](../src/pages/lehrgangpage.vue) |
| Lehrplan | Module und Quartalsbereiche anzeigen und bearbeiten | [CoursePlan.vue](../src/components/CoursePlan.vue), [CourseFieldEditor.vue](../src/components/CourseFieldEditor.vue) |
| Änderungsverlauf | Einträge laden, filtern und mit Details anzeigen | [logpage.vue](../src/pages/logpage.vue) |
| Anmeldung und Registrierung | Eingaben prüfen, API aufrufen und weiterleiten | [loginpage.vue](../src/pages/loginpage.vue), [registerpage.vue](../src/pages/registerpage.vue) |
| E-Mail-Bestätigung | Bestätigungslink verarbeiten und neue Mail anfordern | [emailbestaetigungpage.vue](../src/pages/emailbestaetigungpage.vue) |
| Profil | Kontoinformationen, Anzeigename und Abmeldung | [profilpage.vue](../src/pages/profilpage.vue) |
| Passwort | Sichtbarkeit, Stärke und Passwortänderung | [PasswordInput.vue](../src/components/PasswordInput.vue), [PasswordStrength.vue](../src/components/PasswordStrength.vue), [PasswordChangeForm.vue](../src/components/PasswordChangeForm.vue) |
| Darstellung | Kontoeinstellung laden und Hell, Dunkel oder Automatisch anwenden | [theme.ts](../src/services/theme.ts), [ThemeSettings.vue](../src/components/ThemeSettings.vue) |
| Benutzerverwaltung | Konten und Rollen als Administrator verwalten | [benutzerpage.vue](../src/pages/benutzerpage.vue) |
| Sitzung und Navigation | Benutzerzustand, Zugriff vor Seitenwechsel und direkter Profillink | [auth.ts](../src/services/auth.ts), [index.ts](../src/router/index.ts), [Navbar.vue](../src/components/Navbar.vue), [UserMenu.vue](../src/components/UserMenu.vue) |
| API und Fehler | Anfragen, Zeitlimit, Fehlernummern und globale Rückmeldungen | [lehrway-api.ts](../src/services/lehrway-api.ts), [app-errors.ts](../src/services/app-errors.ts), [AppErrorNotice.vue](../src/components/AppErrorNotice.vue) |
| Durchsuchbare Auswahl | Lange Listen durchsuchen und begrenzt scrollen | [SearchableSelect.vue](../src/components/SearchableSelect.vue) |
| Bestätigungsdialog | Rückfragen für Konflikte, Löschaktionen und Abmeldung | [useConfirm.ts](../src/composables/useConfirm.ts), [ConfirmDialog.vue](../src/components/ConfirmDialog.vue) |
| Gestaltung | Gemeinsame Farben, responsive Layouts und dekorative Motive | [main.css](../src/assets/main.css), [public/images](../public/images/) |

## Zusammenspiel am Beispiel eines Schultags

1. `homepage.vue` lädt Klassen, Schultage, Raumkapazitäten und Konfliktregeln für das Schuljahr.
2. `useClassVisibility.ts` bestimmt die sichtbaren Klassen. Die vollständige Liste bleibt für Konflikt- und Raumberechnungen erhalten.
3. `WeeklySchedule.vue` berechnet bestehende und mögliche Konflikte. Bei Bedarf wird eine Bestätigung eingeholt.
4. Die Komponente sendet `toggle-day` mit Klassen-ID und Wochentag an die Seite.
5. Die Seite speichert die Änderung über die API und lädt die Daten neu.

Die gemeinsamen Planungstypen stehen in [lehrway.ts](../src/types/lehrway.ts). Die automatisierten Prüfungen sind unter [Testfunktionen](Testfunktion.md) beschrieben.

[Zurück zum README](../README.md)