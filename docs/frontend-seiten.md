# Frontend-Seiten

| Seite | Route | Aufgabe |
| --- | --- | --- |
| [Wochenplan](#wochenplan) | `/home` | Klassen, Schultage und Räume planen |
| [Lehrgänge](#lehrgänge) | `/lehrgang` | Module und Lektionen über Quartale verteilen |
| [Änderungsverlauf](#änderungsverlauf) | `/logs` | Änderungen im Team nachvollziehen |
| [Profil](#profil) | `/profil` | Kontoinformationen, Anzeigename, Passwort, Darstellung und Abmeldung |
| [Benutzerverwaltung](#benutzerverwaltung) | `/benutzer` | Konten und Rollen als Administrator verwalten |
| [Login](#login) | `/` | Mit E-Mail und Passwort anmelden |
| [Registrierung](#registrierung) | `/register` | Ein Konto erstellen und Bestätigungs-Mail anfordern |
| [E-Mail-Bestätigung](#e-mail-bestätigung) | `/email-bestaetigen` | E-Mail bestätigen oder neuen Link anfordern |

Alle acht Seiten sind mit aktuellen Bildern im hellen und dunklen Modus dokumentiert. Die Bilder lassen sich durch Anklicken in voller Grösse öffnen. Im automatischen Modus verwendet Lehrway je nach Geräteeinstellung eine dieser beiden Darstellungen.

## Wochenplan

Nach dem Login führt Lehrway zur Wochenübersicht. Links stehen Klassensuche, frei einstellbare Anzahl sichtbarer Klassen und Favoriten. Klassenliste und Wochenansicht lassen sich gemeinsam erweitern. Ausgeblendete Klassen werden bei Konflikten und Raumverbrauch weiterhin berücksichtigt.

In der Tabelle lassen sich Schultage bearbeiten und Raumkapazitäten prüfen. Die Klassenbearbeitung öffnet sich als Seitenleiste. Der Schuljahreswechsel beginnt bei 2026/27.

| Heller Modus | Dunkler Modus |
| --- | --- |
| ![Wochenplan mit Klassenliste, Schultagen und Raumbelegung im hellen Modus](bilder/lehrway-homepage-light.jpeg) | ![Wochenplan mit Klassenliste, Schultagen und Raumbelegung im dunklen Modus](bilder/lehrway-homepage-dark.jpeg) |

[Quellcode](../src/pages/homepage.vue)

## Lehrgänge

Links stehen Suche und Auswahl der Lehrgänge. Nach der Auswahl können Name und Semesterzahl bearbeitet werden. Der Lehrplan zeigt Module, Quartalsbereiche und Lektionen. Vorhandene Bereiche lassen sich bearbeiten und verschieben, sofern das Ziel gültig ist.

| Heller Modus | Dunkler Modus |
| --- | --- |
| ![Lehrgangsseite mit Auswahl und Quartalsplanung im hellen Modus](bilder/lehrway-lehrgangpage-light.jpeg) | ![Lehrgangsseite mit Auswahl und Quartalsplanung im dunklen Modus](bilder/lehrway-lehrgangpage-dark.jpeg) |

[Quellcode](../src/pages/lehrgangpage.vue)

## Änderungsverlauf

Die Logseite bietet Filter nach Text, Benutzer, Änderungsart und Zeitraum. Weitere Einträge können nachgeladen werden. Aufklappbare Details zeigen gespeicherte Vorher-Nachher-Werte und den Schuljahrbezug, soweit diese protokolliert wurden.

| Heller Modus | Dunkler Modus |
| --- | --- |
| ![Änderungsverlauf mit Filtern und Protokolleinträgen im hellen Modus](bilder/lehrway-logpage-light.jpeg) | ![Änderungsverlauf mit Filtern und Protokolleinträgen im dunklen Modus](bilder/lehrway-logpage-dark.jpeg) |

[Quellcode](../src/pages/logpage.vue)

## Profil

Der Profilbereich oben rechts führt direkt zu dieser Seite. Hier lassen sich Anzeigename und Passwort ändern sowie Kontoinformationen ansehen. Die Auswahl Hell, Dunkel oder Automatisch wird für das Konto gespeichert. Die Abmeldung befindet sich ebenfalls im Profil.

| Heller Modus | Dunkler Modus |
| --- | --- |
| ![Profil mit Kontoinformationen, Darstellung und Passwortänderung im hellen Modus](bilder/lehrway-profilpage-light.jpeg) | ![Profil mit Kontoinformationen, Darstellung und Passwortänderung im dunklen Modus](bilder/lehrway-profilpage-dark.jpeg) |

[Quellcode](../src/pages/profilpage.vue)

## Benutzerverwaltung

Diese Seite ist nur für Administratoren zugänglich. Sie können Benutzer anlegen, Rollen ändern und Konten löschen. Schutzregeln verhindern unter anderem die Änderung der eigenen Rolle über diese Verwaltung und den Verlust des letzten Administrators.

| Heller Modus | Dunkler Modus |
| --- | --- |
| ![Benutzerverwaltung mit Konten und Rollen im hellen Modus](bilder/lehrway-benutzerpage-light.jpeg) | ![Benutzerverwaltung mit Konten und Rollen im dunklen Modus](bilder/lehrway-benutzerpage-dark.jpeg) |

[Quellcode](../src/pages/benutzerpage.vue)

## Login

Die Anmeldung verwendet E-Mail und Passwort. Unbestätigte Konten müssen zuerst die E-Mail bestätigen. Zu viele falsche Anmeldeversuche führen zu einer vorübergehenden Begrenzung. Nach erfolgreicher Anmeldung öffnet sich der Wochenplan.

| Heller Modus | Dunkler Modus |
| --- | --- |
| ![Loginseite mit E-Mail- und Passwortfeld im hellen Modus](bilder/lehrway-loginpage-light.jpeg) | ![Loginseite mit E-Mail- und Passwortfeld im dunklen Modus](bilder/lehrway-loginpage-dark.jpeg) |

[Quellcode](../src/pages/loginpage.vue)

## Registrierung

Das Formular enthält Anzeigename, E-Mail, Passwort und Passwortbestätigung sowie eine Stärkenanzeige. Nach der Registrierung wird eine Bestätigungs-Mail angefordert. Die Anmeldung ist erst nach der Bestätigung möglich; eine zusätzliche manuelle Freischaltung ist für diesen Ablauf nicht erforderlich.

| Heller Modus | Dunkler Modus |
| --- | --- |
| ![Registrierungsseite mit Anzeigename und Passwortbestätigung im hellen Modus](bilder/lehrway-registerpage-light.jpeg) | ![Registrierungsseite mit Anzeigename und Passwortbestätigung im dunklen Modus](bilder/lehrway-registerpage-dark.jpeg) |

[Quellcode](../src/pages/registerpage.vue)

## E-Mail-Bestätigung

Der Link aus der Mail öffnet das Bestätigungsformular. Erst nach Eingabe des Registrierungspassworts wird das Konto bestätigt. Der Link ist 24 Stunden gültig und einmal verwendbar. Nach erneutem Anfordern gilt nur der neueste Link. Anschliessend erfolgt die Anmeldung auf der Loginseite.

| Heller Modus | Dunkler Modus |
| --- | --- |
| ![E-Mail-Bestätigung für ein neues Benutzerkonto im hellen Modus](bilder/lehrway-emailbestaetigungspage-light.jpeg) | ![E-Mail-Bestätigung für ein neues Benutzerkonto im dunklen Modus](bilder/lehrway-emailbestaetigungspage-dark.jpeg) |

[Quellcode](../src/pages/emailbestaetigungpage.vue)

[Zurück zum README](../README.md)