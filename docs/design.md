# Design

Lehrway verwendet eine ruhige Grundpalette, damit die Zustände im Wochenplan schnell erkennbar sind. Klasse und Wochentag bleiben im jeweiligen Kontext sichtbar. Konfliktdialoge erklären, welche Klassen oder Räume betroffen sind.

## Farbpalette

Die folgenden Werte beschreiben die helle Grundpalette. Der dunkle Modus verwendet eigene Werte der gemeinsamen CSS-Variablen.

| Rolle | Farbe | Einsatz |
| --- | --- | --- |
| Primärfarbe | `#205447` | Wichtige Aktionen und Hervorhebungen |
| Seitenhintergrund | `#f3f4f1` | Hintergrund hinter Tabellen und Formularen |
| Oberfläche | `#ffffff` | Karten, Eingabefelder und Dialoge |
| Text | `#202c29` | Überschriften und Standardtext |
| Warnung | `#fff4c7` | Möglicher Konflikt beim Eintragen eines Schultags |
| Konflikt | `#fbe8e5` | Belegter Schultag mit bestehendem Konflikt |
| Direkte Aktion | `#e9ecea` | Plus- oder Minus-Hälfte eines Schultagfelds mit Konflikt |

Die gemeinsamen Regeln stehen in [main.css](../src/assets/main.css), die Schultagfelder in [WeeklySchedule.vue](../src/components/WeeklySchedule.vue).

## Hell, Dunkel und Automatisch

Im Profil kann zwischen drei Darstellungsmodi gewählt werden:

- **Hell:** Helle Oberflächen mit dunkler Schrift.
- **Dunkel:** Dunkle Oberflächen mit heller Schrift.
- **Automatisch:** Folgt der hellen oder dunklen Geräteeinstellung und reagiert auf deren Änderungen.

Die Auswahl wird pro Benutzer in der Datenbank gespeichert. Die Oberfläche zeigt Änderungen sofort; schlägt das Speichern fehl, wird der vorherige Modus wiederhergestellt. Nach der Abmeldung wird wieder die Geräteeinstellung verwendet.

### Vergleich am Beispiel des Profils

| Heller Modus | Dunkler Modus |
| --- | --- |
| ![Profilseite mit Darstellungseinstellungen im hellen Modus](bilder/lehrway-profilpage-light.jpeg) | ![Profilseite mit Darstellungseinstellungen im dunklen Modus](bilder/lehrway-profilpage-dark.jpeg) |

Weitere Ansichten stehen in der [Übersicht aller Frontend-Seiten](frontend-seiten.md).

## Rosen- und Blütenmotive

Ein dezenter Rosenzweig ergänzt die freie Hintergrundfläche. Links erscheint eine kleinere, gespiegelte Variante. Die Navbar verwendet ein eigenes Blütenmuster über die gesamte Breite. Karten und Formulare behalten ruhige Oberflächen, damit Texte lesbar bleiben.

Die Motive sind selbst gezeichnete lokale SVG-Dateien. Ihre Farbe folgt dem jeweiligen Darstellungsmodus. Sie reagieren nicht auf Maus- oder Touch-Eingaben und werden beim Drucken ausgeblendet.

- [Rosenzweig](../public/images/lehrway-botanical.svg)
- [Blütenmuster der Navbar](../public/images/lehrway-blossoms.svg)

## Handy- und Tabletansicht

Navigation, Formulare und Karten passen sich an schmale Bildschirme an. Breite Planungstabellen erhalten einen eigenen horizontalen Scrollbereich. Die Klassenbearbeitung bleibt als Seitenleiste erreichbar. Abstände und Motive werden auf kleinen Geräten angepasst.

## Bedienmuster

- **Navigation.** Wochenplan, Lehrgänge und Logs sind nach dem Login erreichbar. Administratoren sehen zusätzlich die Benutzerverwaltung. Ein Klick auf den Profilbereich führt direkt zum Profil.
- **Klassenansicht.** Klassenliste und Wochenansicht verwenden dieselbe Begrenzung und lassen sich gemeinsam erweitern. Favoriten stehen vorne; das Limit lässt sich nicht unter ihre Anzahl setzen.
- **Tabellen.** Die Wochenansicht richtet Klassen an Wochentagen aus. Der Lehrplan richtet Module an Quartalen aus.
- **Auswahllisten.** Lange Listen bieten eine Suche und einen begrenzten Scrollbereich.
- **Rückmeldungen.** Formularfehler erscheinen bei der Eingabe. API-Fehler können eine Fehlernummer zur Zuordnung zum Backend-Log enthalten.
- **Schultagfelder.** Die farbige Hälfte öffnet Konfliktdetails. Die zweite Hälfte führt die mit `+` oder `−` bezeichnete Aktion direkt aus.
- **Passwörter.** Das Auge schaltet die Sichtbarkeit um. Die Stärkenanzeige dient als Orientierung; die Passwortregeln werden zusätzlich im Backend geprüft.

## Ursprünglicher Entwurf

Das Mockup zeigt die frühe Idee einer Wochenansicht mit Klassenauswahl und Bearbeitungsbereich.

![Ursprüngliches Lehrway-Mockup für die Wochenübersicht](mockups/Mockup_Lehrway.png)

Die umgesetzte Oberfläche ergänzt Seitenleiste, Favoriten, Konfliktdialoge, Profil und Darstellungsmodi. Aktuelle Bilder beider Darstellungsmodi und alle Routen stehen in der [Übersicht der Frontend-Seiten](frontend-seiten.md).

[Zurück zum README](../README.md)