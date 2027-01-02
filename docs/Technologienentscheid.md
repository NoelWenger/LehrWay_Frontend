# Technologieentscheid

Lehrway verwendet ein Vue-Frontend für die interaktive Planung und eine Express-API für Anmeldung, Speicherung und Protokollierung. Die Wochenansicht kann Konflikte aus den geladenen Planungsdaten berechnen, bevor jemand einen Schultag einträgt. Gespeicherte Änderungen stehen dem Team über die API zur Verfügung.

| Bereich | Technologie | Einsatz in Lehrway |
| --- | --- | --- |
| Oberfläche | Vue 3 | Reaktive Tabellen, Formulare, Dialoge und wiederverwendbare Komponenten |
| Typisierung | TypeScript | Typen für Planungsdaten, Benutzer und Komponenten |
| Entwicklung und Build | Vite | Entwicklungsserver mit API-Proxy und Produktionsbuild |
| Navigation | Vue Router | Seitenwechsel sowie Sitzungs- und Rollenprüfung vor geschützten Seiten |
| Gestaltung | CSS und SVG | Gemeinsame Farben, responsive Layouts, Darstellungsmodi und Rosenmotive |
| API-Zugriff | Fetch API | JSON-Anfragen, Sitzungs-Cookie, Abbruch und Fehlerauswertung |
| Tests | Vitest, Vue Test Utils und jsdom | Dienste, Komponenten und das Zusammenspiel mehrerer Frontend-Teile prüfen |
| Testabdeckung | V8 über Vitest | Bericht über die während der Tests ausgeführten Quellcodebereiche |

## Entscheidungen für das Frontend

### Komponenten für wiederkehrende Bedienabläufe

Wochenansicht, Klassenbearbeitung und Lehrplan haben eigene Komponenten. Der Bestätigungsdialog wird für Konflikte und Löschaktionen gemeinsam verwendet. Lange Auswahllisten nutzen eine durchsuchbare Komponente. Passwortfelder und die Stärkenanzeige werden ebenfalls wiederverwendet.

### Gemeinsamer API-Zugriff

[lehrway-api.ts](../src/services/lehrway-api.ts) bündelt Anfragen an `/api`, sendet das Sitzungs-Cookie und den App-Header und verarbeitet JSON-Antworten und Fehlernummern. Anfragen können abgebrochen werden und haben ein Zeitlimit. Fehlgeschlagene Schreibanfragen werden nicht automatisch wiederholt, weil die Änderung bereits gespeichert worden sein könnte.

[auth.ts](../src/services/auth.ts) verwaltet den aktuellen Benutzer. Die Rollenprüfung im Router steuert die Navigation; die tatsächliche Zugriffskontrolle übernimmt zusätzlich das Backend.

### Kontoeinstellungen in der Datenbank

Favoriten werden pro Benutzer und Schuljahr gespeichert. Der Darstellungsmodus gilt pro Benutzer über alle Geräte. Der lokale Cache beschleunigt die Darstellung, während die Datenbank die gespeicherte Auswahl liefert. Die Anzahl sichtbarer Klassen wird dagegen im jeweiligen Browser gespeichert.

[useClassVisibility.ts](../src/composables/useClassVisibility.ts) verwaltet die gemeinsame Klassenansicht. [theme.ts](../src/services/theme.ts) setzt Hell, Dunkel oder Automatisch um und verhindert, dass verspätete Antworten eines anderen Kontos übernommen werden.

### Gemeinsame Gestaltung

[main.css](../src/assets/main.css) enthält Farben, Grundelemente und responsive Regeln. CSS-Variablen erlauben den Wechsel zwischen Hell und Dunkel. Im automatischen Modus wird die Geräteeinstellung ausgewertet. Die Rosenmotive sind lokale SVG-Dateien und werden als dekorative Masken eingebunden.

### Automatisierte Prüfungen

Die Tests laufen mit nachgebildeten API-Antworten in jsdom. Dadurch können auch Fehler, verzögerte Antworten und Kontowechsel gezielt geprüft werden. Das tatsächliche Browserlayout und den vollständigen Ablauf mit Backend ersetzen diese Tests nicht.

## Konfiguration im Code

- Abhängigkeiten, Node.js-Version und Befehle: [package.json](../package.json).
- Entwicklungsproxy und Pfadalias: [vite.config.ts](../vite.config.ts).
- Seiten und Zugriff vor der Navigation: [src/router/index.ts](../src/router/index.ts).
- Testumgebung und Abdeckung: [vitest.config.ts](../vitest.config.ts).
- API, SMTP und Datenbank: [Backend-Repository](https://github.com/NoelWenger/LehrWay_Backend).

[Zurück zum README](../README.md)