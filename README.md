# Lehrway – Klassen und Lehrgänge gemeinsam planen

**IPT 8.1** · Vue 3 · TypeScript · Vite · Express · MariaDB

Lehrway ist eine Webanwendung für die gemeinsame Schulplanung. In der Wochenansicht sieht das Team, welche Klassen an welchen Tagen Unterricht haben, wie viele Räume dafür benötigt werden und wo Konflikte entstehen. Auf der Lehrgangsseite lassen sich Module und Lektionen über mehrere Quartale planen.

| Heller Modus | Dunkler Modus |
| --- | --- |
| ![Wochenplan mit Klassen, Schultagen und Raumkapazitäten im hellen Modus](docs/bilder/lehrway-homepage-light.jpeg) | ![Wochenplan mit Klassen, Schultagen und Raumkapazitäten im dunklen Modus](docs/bilder/lehrway-homepage-dark.jpeg) |

[Seiten und Routen ansehen](docs/frontend-seiten.md) · [Ursprüngliches Mockup ansehen](docs/mockups/Mockup_Lehrway.png)

## Nutzen und Ziele

- **Schultage und Räume gemeinsam planen.** Die Wochenansicht zeigt Unterrichtstage und Raumkapazitäten in derselben Tabelle.
- **Konflikte vor dem Eintragen erkennen.** Lehrway zeigt betroffene Klassenregeln und fehlende Räume. Das Planungsteam entscheidet, ob es die Änderung trotzdem übernimmt.
- **Lehrpläne über mehrere Semester pflegen.** Die Quartalsansicht zeigt, wann ein Modul stattfindet und wie viele Lektionen dafür vorgesehen sind.
- **Änderungen im Team nachvollziehen.** Der Änderungsverlauf bietet Filter und für entsprechend protokollierte Änderungen einen Vorher-Nachher-Vergleich.
- **Die eigene Ansicht anpassen.** Favoriten halten wichtige Klassen vorne. Hell, Dunkel und Automatisch werden pro Benutzer in der Datenbank gespeichert.

## Funktionen

| Bereich | Was du damit machen kannst |
| --- | --- |
| **Wochenplan** | Schuljahr wählen, Klassen suchen und verwalten, Schultage festlegen und Raumkapazitäten anpassen |
| **Klassenansicht und Favoriten** | Anzahl sichtbarer Klassen frei eingeben, beide Ansichten gemeinsam erweitern und Favoriten pro Benutzer und Schuljahr geräteübergreifend speichern |
| **Regeln und Labels** | Konfliktregeln festlegen und gemeinsame farbige Labels zuweisen, umbenennen und löschen |
| **Lehrgänge** | Lehrgänge mit zwei, vier, sechs oder acht Semestern verwalten und Module mit Lektionen über Quartale planen |
| **Änderungsverlauf** | Nach Text, Benutzer, Änderungsart und Zeitraum filtern und ältere Einträge nachladen |
| **Benutzerkonto** | Registrieren, E-Mail bestätigen und mit E-Mail und Passwort anmelden; Fehlversuche werden begrenzt |
| **Profil** | Anzeigenamen ändern, Kontoinformationen ansehen, Passwort ändern und abmelden |
| **Darstellung** | Hellen, dunklen oder automatischen Modus wählen; angepasste Handy- und Tabletansicht mit dezenten Rosenmotiven nutzen |
| **Administration** | Als Administrator Benutzerkonten und Rollen verwalten |

## Architektur

```mermaid
flowchart LR
    Browser["Frontend · Vue 3, TypeScript, Vite"]
    API["Backend · Node.js und Express"]
    DB[("MariaDB")]
    SMTP["SMTP · Bestätigungs-Mail"]

    Browser <-->|"HTTP und JSON · Sitzungs-Cookie"| API
    API <-->|SQL| DB
    API --> SMTP
```

Dieses Repository enthält das Frontend. API und Datenbankkonfiguration befinden sich im [Lehrway-Backend](https://github.com/NoelWenger/LehrWay_Backend).

## Lokal starten

**Voraussetzungen:** Node.js gemäss `engines` in [package.json](package.json), npm und ein laufendes Lehrway-Backend mit MariaDB. Unterstützt werden Node.js ab 22.18 innerhalb der 22er-Reihe oder ab 24.12.

Im Frontend-Ordner ausführen:

```bash
npm ci --include=dev
npm run dev
```

Öffne die Adresse, die Vite im Terminal anzeigt. Das Frontend verwendet relative Anfragen an `/api`. Der Entwicklungsserver leitet sie gemäss [vite.config.ts](vite.config.ts) an `http://127.0.0.1:3000` weiter. Für ein anderes lokales Backend wird dort `server.proxy['/api'].target` angepasst. Eine Variable `VITE_API_URL` wird vom aktuellen API-Dienst nicht ausgewertet.

Für die Auslieferung muss der Webserver `/api` an das Backend weiterleiten. Direkte Aufrufe von Frontend-Routen wie `/profil` müssen auf `index.html` zurückfallen. Die öffentliche Frontend-Adresse gehört im Backend in `APP_URL`, damit Bestätigungslinks auf die richtige Installation zeigen.

## Prüfen und bauen

```bash
npm run test:all
```

Dieser Befehl prüft die Testtypen, führt die Frontend-Tests aus und erstellt den Produktionsbuild einschliesslich der TypeScript-Prüfung. Die Tests benötigen kein laufendes Backend. Der Build liegt anschliessend in `dist/`.

Einzelne Befehle und die Erklärung der geprüften Funktionen stehen in der [Testanleitung](docs/TestAnleitung.md) und unter [Testfunktionen](docs/Testfunktion.md).

## Dokumentation

| Dokument | Inhalt |
| --- | --- |
| [Technologieentscheid](docs/Technologienentscheid.md) | Technologien und Aufteilung zwischen Frontend und Backend |
| [Modulübersicht](docs/moduleuebersicht.md) | Seiten, Komponenten und Dienste mit Links zum Code |
| [Funktionsübersicht](docs/funktionsuebersicht.md) | Bedienabläufe, Konfliktprüfung und wichtige Funktionen |
| [Frontend-Seiten](docs/frontend-seiten.md) | Alle Seiten mit Bildern im hellen und dunklen Modus |
| [Design](docs/design.md) | Farben, Darstellungsmodi, responsive Ansicht und Rosenmotive |
| [Testanleitung](docs/TestAnleitung.md) | Voraussetzungen und Befehle zum Ausführen der Tests |
| [Testfunktionen](docs/Testfunktion.md) | Welche Funktionen und Fehlerfälle die Tests prüfen |
| [Protokolle](docs/Protokolle/) | Projektbesprechungen und Arbeitsstand |

## Projektteam

Lehrway entstand im Rahmen der Projektarbeit **IPT 8.1**. Zum Team gehören **Luka, Noël, Khalil und Kenan**.