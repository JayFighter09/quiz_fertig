# Testprotokoll Mediamatik-Kurzquiz

Getestet am 07.12.2026 · Chrome (headless) · 320 px, 375 px und 1280 px · PHP 8.3 · Test mit curl gegen `anfrage.php`

> Diese Tests hat Claude beim Aufsetzen gemacht. Jesse wiederholt sie auf dem eigenen Laptop
> (Chrome, Entwicklertools) und trägt Datum und Ergebnis neu ein.

## Eingaben prüfen (Browser und PHP)

| Nr | Testfall | Erwartet | Status |
|----|----------|----------|--------|
| 1 | Alles leer absenden | Fehlerliste (Mail, Lehrjahr, 8 Fragen), alle rot markiert, **kein Request** | ✓ |
| 2 | Mail `lea@` | «Bitte gib eine gültige E-Mail-Adresse ein.» | ✓ |
| 3 | Mail `a@b` | Browser lässt durch, PHP lehnt ab (422) | ✓ |
| 4 | curl: `lehrjahr=9` | «Bitte wähle dein Lehrjahr (1 bis 4).» (422) | ✓ |
| 5 | curl: Antwort-ID 99 bei Frage 8 | «Diese Antwort gibt es bei Frage 8 nicht.» (422) | ✓ |
| 6 | curl: Antwort von Frage 2 bei Frage 1 | «Diese Antwort gibt es bei Frage 1 nicht.» (422) | ✓ |
| 7 | Name mit 101 × «ü» | abgelehnt (422) | ✓ |
| 8 | Name mit 100 × «ü» | gespeichert, `length(name)` = 100 | ✓ |
| 9 | Fehlversuche 1–7 | keine neue Zeile in `ergebnisse` | ✓ |
| 10 | GET auf `anfrage.php` | 405 «Bitte das Formular verwenden.» | ✓ |

## Datenfluss und Meldungen

| Nr | Testfall | Erwartet | Status |
|----|----------|----------|--------|
| 11 | Gültig absenden | Grüne Meldung «Danke! Du hast 7 von 8 Punkten …», neue Zeile in `ergebnisse` + 8 Zeilen in `gegebene_antworten` | ✓ |
| 12 | Nach dem Absenden | Richtige Antworten grün, falsche rot, Button «Nochmals spielen» | ✓ |
| 13 | Datenbank fehlt | 500 «Die Fragen konnten nicht geladen werden.», Details nur im Log | ✓ |
| 14 | Server gestoppt, absenden | rot «Keine Verbindung zum Server.» | [FEHLT: auf dem Laptop testen] |

## Umlaute und Sonderzeichen

| Nr | Eingabe | Gespeichert als | Status |
|----|---------|-----------------|--------|
| 15 | `Müller-Lüdenscheidt` / `Zoë` | genau so, `length` = 19 | ✓ |
| 16 | `<b>fett</b>` / `Ayşe 🌯` | genau so als Text | ✓ |
| 17 | `x'); DROP TABLE ergebnisse;--` / `O'Brien` | als Text gespeichert, Tabelle existiert noch (Prepared Statement) | ✓ |
| 18 | Mail `jürg@bärn.ch` | abgelehnt (bekannte Grenze von PHP) | ✓ |

## Handy und Bedienung

| Nr | Testfall | Erwartet | Status |
|----|----------|----------|--------|
| 19 | 320 px und 375 px | kein seitliches Scrollen, Felder untereinander, Button breit | ✓ |
| 20 | 375 px, ganz unten leer absenden | Fehlerliste scrollt ins Bild | ✓ |
| 21 | Nur Tastatur (Tab, Pfeile, Leertaste, Enter) | bis zur grünen Meldung bedienbar, Fokus sichtbar | ✓ |
| 22 | Echtes Handy im WLAN (`php -S 0.0.0.0:8000`) | Quiz läuft auf dem Handy | [FEHLT: selbst testen] |

## Gefundene Fehler

- Test 12: Eine gewählte Antwort blieb nach der Auswertung blau statt grün oder rot.
  Ursache: Die Regel `.option:has(input:checked)` war stärker als `.is-correct` / `.is-wrong`.
  Fix: Selektoren in `style.css` ergänzt. Nochmals getestet: ✓
