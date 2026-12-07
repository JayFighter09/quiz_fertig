# Testprotokoll Mediamatik-Kurzquiz

Getestet am 07.12.2026 · Chrome (headless) · 320 px, 375 px und 1280 px · PHP 8.3 · curl gegen `anfrage.php`

> Diese Tests hat Claude beim Aufsetzen gemacht. Jesse wiederholt sie auf dem eigenen Laptop
> (Chrome, F12 → Netzwerk und Konsole) und trägt Datum und Ergebnis neu ein.

## Eingaben prüfen (Browser und PHP)

| Nr | Testfall | Erwartet | Status |
|----|----------|----------|--------|
| 1 | Alles leer absenden | Fehlerliste (Mail, Lehrjahr, Selbsteinschätzung, 10 Fragen), 13 Stellen rot, **kein Request** im Netzwerk-Tab | ✓ |
| 2 | Mail `lea@` | «Bitte gib eine gültige E-Mail-Adresse ein.» | ✓ |
| 3 | Mail `a@b` | Browser lässt durch, PHP lehnt ab (422) | ✓ |
| 4 | Regler nicht bewegt | «Bitte stell bei Frage 9 den Regler ein (1 bis 10).» | ✓ |
| 5 | curl: `lehrjahr=9` | «Bitte wähle dein Lehrjahr (1 bis 4).» (422) | ✓ |
| 6 | curl: `selbsteinschaetzung` fehlt / `=0` | «Bitte schätze mit dem Regler ein …» (422) | ✓ |
| 7 | curl: `f9=99` und `f9=3.5` | «Bitte stell bei Frage 9 den Regler ein (1 bis 10).» (422) | ✓ |
| 8 | curl: `gefallen=7` | «Beim Gefallen geht nur 1 bis 5.» (422) | ✓ |
| 9 | curl: Antwort-ID 99 bei Frage 8 | «Diese Antwort gibt es bei Frage 8 nicht.» (422) | ✓ |
| 10 | Fehlversuche 1–9 | keine neue Zeile in `ergebnisse` (vorher 0, nachher 0) | ✓ |
| 11 | GET auf `anfrage.php` | 405 «Bitte das Formular verwenden.» | ✓ |

## Datenfluss, Ergebnis und Drucken

| Nr | Testfall | Erwartet | Status |
|----|----------|----------|--------|
| 12 | Gültig absenden (2 Fehler eingebaut) | Ergebnis-Karte «8 / 10 · 80 % · Stark gemacht!», grüne Meldung, neue Zeile in `ergebnisse` + 10 Zeilen in `gegebene_antworten` | ✓ |
| 13 | Ergebnis-Liste | Richtige Antworten grün mit ✓, falsche rot mit «richtig: …», auch bei Reglern | ✓ |
| 14 | «Gefallen» nicht bewegt | wird nicht mitgeschickt, in der DB `NULL` | ✓ |
| 15 | «Ergebnis drucken» | Druckvorschau zeigt nur das Ergebnis auf 1 A4-Seite, ohne Formular und Buttons | ✓ |
| 16 | «Nochmals spielen» | Formular leer, alle Regler zurück auf «–», 0 von 10 | ✓ |
| 17 | Server gestoppt, absenden | rot «Keine Verbindung zum Server.» | [FEHLT: auf dem Laptop testen] |

## Umlaute und Sonderzeichen

| Nr | Eingabe | Gespeichert als | Status |
|----|---------|-----------------|--------|
| 18 | `Müller-Lüdenscheidt` / `Zoë` | genau so, `length(name)` = 19 | ✓ |
| 19 | `<b>fett</b>` / `Ayşe 🌯` | genau so als Text, im Ergebnis nicht fett (textContent) | [FEHLT: selbst im Formular testen] |
| 20 | `x'); DROP TABLE ergebnisse;--` / `O'Brien` | als Text gespeichert, Tabelle existiert noch (Prepared Statement) | [FEHLT: selbst im Formular testen] |
| 21 | Mail `jürg@bärn.ch` | abgelehnt (bekannte Grenze von PHP) | [FEHLT: selbst testen] |

## Handy und Bedienung

| Nr | Testfall | Erwartet | Status |
|----|----------|----------|--------|
| 22 | 320 px und 375 px | kein seitliches Scrollen, Regler gross genug für den Finger, Buttons untereinander | ✓ |
| 23 | 375 px, ganz unten leer absenden | Fehlerliste scrollt ins Bild | ✓ |
| 24 | Nur Tastatur (Tab, Pfeiltasten bei Reglern, Enter) | bis zum Ergebnis bedienbar, Fokus sichtbar | [FEHLT: selbst testen] |
| 25 | Echtes Handy im WLAN (`php -S 0.0.0.0:8000`) | Quiz läuft auf dem Handy | [FEHLT: selbst testen] |

## Gefundene Fehler

- Erste Version: Eine gewählte Antwort blieb nach der Auswertung blau statt grün oder rot.
  Ursache: `.option:has(input:checked)` war stärker als `.is-correct` / `.is-wrong`. Fix in `style.css`. ✓
- Regler haben immer einen Wert, auch wenn man sie nie anfasst. Darum zählt ein Regler erst als
  beantwortet, wenn man ihn bewegt hat (`data-eingestellt`). Nicht bewegte Regler schickt `script.js` nicht mit,
  PHP meldet dann den Fehler. ✓
