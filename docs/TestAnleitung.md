# Testanleitung – Frontend

Die Befehle werden im Hauptordner `LehrWay_Frontend` ausgeführt. Benötigt werden Node.js gemäss [package.json](../package.json) und npm. Backend, Datenbank und SMTP müssen für diese automatisierten Tests nicht laufen.

## 1. Abhängigkeiten installieren

```bash
npm ci --include=dev
```

Damit werden die Versionen aus `package-lock.json` einschliesslich der Testwerkzeuge installiert. Wenn Vite, Vitest oder vue-tsc nicht gefunden werden, zuerst diesen Schritt prüfen.

## 2. Alle Prüfungen ausführen

```bash
npm run test:all
```

Der Befehl führt nacheinander aus:

1. Typprüfung der Testdateien.
2. Automatisierte Tests mit Vitest.
3. Produktionsbuild und Typprüfung der Anwendung.

Erfolgreich ist der Lauf, wenn die Tests als bestanden gemeldet werden und auch der Build ohne Fehler endet.

## Weitere Befehle

| Befehl | Aufgabe |
| --- | --- |
| `npm test` | Alle Frontend-Tests einmal ausführen |
| `npm run test:watch` | Tests während der Entwicklung bei Änderungen erneut ausführen |
| `npm run test:types` | Typen der Testdateien prüfen |
| `npm run type-check` | Typen der Anwendung prüfen |
| `npm run build` | Anwendung prüfen und nach `dist/` bauen |
| `npm run test:coverage` | Tests mit Abdeckungsbericht ausführen; HTML-Bericht unter `coverage/index.html` öffnen |

Eine einzelne Testdatei ausführen:

```bash
npm test -- tests/theme.test.ts
```

## Zusätzlich im Browser prüfen

Mit laufendem Backend starten:

```bash
npm run dev
```

Danach wichtige Abläufe durchgehen: Registrierung und echte Bestätigungs-Mail, Anmeldung, Wochenplanung, Favoriten, Profil und Passwortänderung sowie die drei Darstellungsmodi. Handy- und Tabletbreiten, Tabellen-Scrollen, Tastaturbedienung und Lesbarkeit ebenfalls ansehen.

Diese Sichtprüfung ergänzt die automatisierten Tests, da jsdom kein vollständiges Browserlayout darstellt.

[Was die Tests prüfen](Testfunktion.md) · [Zurück zum README](../README.md)