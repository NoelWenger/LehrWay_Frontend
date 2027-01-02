# Testfunktionen – Frontend

Die Tests prüfen Dienste, einzelne Komponenten und ihr Zusammenspiel auf den Seiten. Sie verwenden Vitest, Vue Test Utils und jsdom. Die Konfiguration steht in [vitest.config.ts](../vitest.config.ts).

## Aufbau und Testarten

- **Unit-Tests** prüfen einzelne Funktionen und Zustände, etwa den API-Dienst oder die Sortierung der Klassen.
- **Komponententests** bedienen Vue-Komponenten und prüfen Eingaben, sichtbare Rückmeldungen und ausgelöste Ereignisse.
- **Integrationstests im Frontend** prüfen mehrere zusammenarbeitende Komponenten und Dienste. API-Antworten werden dabei nachgebildet; es wird kein echtes Backend gestartet.

[setup.ts](../tests/setup.ts) verhindert unbeabsichtigte echte Fetch-Anfragen, räumt Komponenten auf und setzt Zeitsteuerung und lokalen Speicher nach den Tests zurück.

## Geprüfte Bereiche

| Testdatei | Welche Funktionen und Fehlerfälle geprüft werden |
| --- | --- |
| [api.test.ts](../tests/api.test.ts) | Cookie, App-Header und JSON; Request-ID; verständliche Fehler ohne interne Serverdetails; leere Antworten; Netzwerkfehler; Zeitlimit und Abbruch; keine automatische Wiederholung von Schreibanfragen |
| [auth-routing.test.ts](../tests/auth-routing.test.ts) | Benutzer laden; 401 als Sitzungsende behandeln, Serverausfall dagegen nicht; lokalen Zustand erst nach erfolgreichem Logout leeren; Bestätigungsdialog und globale Fehlerrückmeldungen |
| [router.test.ts](../tests/router.test.ts) | Öffentliche Seiten ohne Anmeldung; Weiterleitung bei fehlender Sitzung; Planungsseiten für normale Benutzer; Adminseite nur für Administratoren |
| [components.test.ts](../tests/components.test.ts) | Passwortsichtbarkeit und Stärke; Unicode-Zeichen und UTF-8-Bytes; Mengenfeld und Favoriten-Untergrenze; Schuljahresgrenze; Konflikte einschliesslich ausgeblendeter Klassen; Bestätigung und Erweiterung |
| [visibility.test.ts](../tests/visibility.test.ts) | Sortierung, freie gültige Limits und Suche; Favoriten vorne; korrekt angeklickte Klassen-ID; Favoritenlimit; Konten- und Jahreswechsel; verspätete oder ungültige Antworten; blockierter Browserspeicher |
| [course-editor.test.ts](../tests/course-editor.test.ts) | Lektionen und Quartalsbereiche speichern; Überschneidungen abweisen; doppelte Speicherung verhindern; Suchauswahl und Weitergabe der gewählten ID |
| [labels-plan-controls.test.ts](../tests/labels-plan-controls.test.ts) | Labelauswahl, Erstellung, gemeinsame Farbe und Entfernen der Zuordnung; ungültige Antworten; Quartalsauswahl und verbundene Felder; Modulnamen; Fokus und Schliesssperre der Seitenleiste |
| [forms.test.ts](../tests/forms.test.ts) | Login und 429-Rückmeldung; ungültige Erfolgsantworten; Passwortwiederholung bei Registrierung; keine Sitzung vor Bestätigung; Bestätigungslink, erneute Mail und Ablauf; Passwortänderung, Bytegrenze und Fehlerzustände |
| [planning-integration.test.ts](../tests/planning-integration.test.ts) | Gemeinsames Erweitern beider Klassenansichten; Suche ohne verfälschte Raumrechnung; letzten vollständigen Plan bei Ladefehler erhalten; Labels umbenennen und löschen; Namens- und Sitzungskonflikte |
| [pages-integration.test.ts](../tests/pages-integration.test.ts) | Profil laden, Namen speichern und verwerfen; Kontowechsel, Abmeldung und Passwortwechsel; Adminaktionen; Lehrgangsaktionen und Logfilter mit Fehlerfällen |
| [theme.test.ts](../tests/theme.test.ts) | Alle Darstellungsmodi; Geräteänderung im automatischen Modus; sofortige Anzeige und spätere Speicherbestätigung; Rücknahme bei Fehler; Kontentrennung, verspätete Antworten, Abmeldung, andere Tabs und erneutes Laden beim Fensterwechsel |

## Beispiel: Warum ein Fehlerfall getestet wird

Beim Speichern der Darstellung wird die Auswahl sofort angezeigt. Ein Test lässt die API anschliessend fehlschlagen. Er prüft, dass der vorherige Modus wieder erscheint und eine Fehlermeldung sichtbar wird. So wird verhindert, dass die Oberfläche eine erfolgreiche Speicherung vortäuscht.

## Typprüfung und Build

`test:types` prüft die Testdateien mit TypeScript. `build` prüft die Anwendung und erzeugt den auslieferbaren Build. Beide Prüfungen ergänzen die Verhaltenstests und sind in `test:all` enthalten.

## Testabdeckung und Grenzen

`test:coverage` zeigt, welche Quellcodebereiche während der Tests ausgeführt wurden. Eine hohe Abdeckung beweist weder Fehlerfreiheit noch vollständige fachliche Prüfung.

Die Tests prüfen keine echte Mailzustellung, keine echte MariaDB und keinen vollständigen Browserablauf gegen das Backend. CSS-Layout, Rosenmotive, tatsächliche Touchbedienung und Lesbarkeit müssen zusätzlich im Browser angesehen werden. Die Backend-Integrationstests prüfen API und Datenbank separat.

[Tests ausführen](TestAnleitung.md) · [Zurück zum README](../README.md)