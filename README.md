# Mediamatik-Kurzquiz · Modul 307

Interaktive Webseite mit Formular: 10 einfache Fragen rund um Mediamatik, 8 zum Anklicken und 2 mit Schieberegler.
Dazu ein Regler zur Selbsteinschätzung und einer fürs Feedback. Am Schluss gibt es eine Ergebnis-Seite, die man drucken kann.
Die Antworten gehen per `fetch` an PHP, werden dort geprüft und ausgewertet und in SQLite gespeichert.

```
Formular → script.js → fetch POST → anfrage.php → db.php (PDO) → quiz.db → JSON zurück → Meldung
```

## Schnellstart

**`start.bat` doppelklicken.** Fertig.

Beim allerersten Mal installiert `start.bat` PHP (dauert 1–2 Minuten). Danach das Fenster schliessen und `start.bat` nochmals doppelklicken. Der Browser öffnet `http://localhost:8000` mit dem Quiz.

> `index.html` **nicht** direkt doppelklicken. Dann läuft kein PHP und es kommt «Die Fragen konnten nicht geladen werden».

## Dateien

| Datei | Aufgabe |
|-------|---------|
| `start.bat` | installiert PHP falls nötig, erstellt die Datenbank, startet Server und Browser |
| `index.html` | Formular (Vorname, Name, E-Mail, Lehrjahr, Regler) und Ergebnis-Karte |
| `style.css` | Design, Regler, Fehler-Markierung, Handy-Ansicht, Druckansicht |
| `script.js` | Fragen laden, Regler, Prüfung im Browser, Absenden, Meldungen, Ergebnis und Drucken |
| `fragen.php` | gibt die Fragen aus der Datenbank als JSON zurück (ohne Lösung) |
| `anfrage.php` | prüft alles, rechnet die Punkte, speichert mit Prepared Statements |
| `db.php` | Verbindung zur Datenbank (PDO) und `antworte()` |
| `schema.sql` | Tabellen und Fragen (Spalte `typ`: `auswahl` oder `regler`) |
| `datenbank-erstellen.php` | erzeugt `quiz.db` aus `schema.sql` |
| `TESTS.md` | Testprotokoll |

Ergebnisse ansehen: `quiz.db` mit «DB Browser for SQLite» oder der SQLite-Erweiterung in VS Code öffnen.
Fragen ändern: `schema.sql` anpassen, oben `PRAGMA user_version` um 1 erhöhen, `start.bat` neu starten. Dann wird `quiz.db` neu erstellt (alte Ergebnisse sind dann weg).

---

## Anleitung Schritt für Schritt (Windows)

### 1. Quiz starten

1. Ordner `quiz_fertig` öffnen.
2. `start.bat` doppelklicken.
3. Falls Windows «Der Computer wurde durch Windows geschützt» zeigt: **Weitere Informationen → Trotzdem ausführen**.
4. Beim ersten Mal wird PHP installiert. Danach Fenster schliessen, `start.bat` nochmals doppelklicken.
5. Der Browser zeigt das Quiz. Das schwarze Fenster offen lassen, solange du spielst.

### 2. In VS Code öffnen

1. VS Code installieren: https://code.visualstudio.com
2. VS Code → **Datei → Ordner öffnen** → `quiz_fertig` wählen.
3. Starten geht auch hier: **Terminal → Neues Terminal** → `.\start.bat` eingeben.

### 3. Auf GitHub hochladen

Git ist im Ordner schon eingerichtet, die ersten Commits sind gemacht.

1. Git installieren: https://git-scm.com/download/win (alles auf Standard lassen). VS Code danach neu starten.
2. Einmalig im VS-Code-Terminal deinen Namen eintragen:
   ```bash
   git config --global user.name "Jesse Zurlinden"
   git config --global user.email "DEINE-GITHUB-MAIL"
   ```
3. Auf https://github.com einloggen → oben rechts **+ → New repository**.
4. Name: `m307-mediamatik-kurzquiz`, **Private** oder Public (wie Beni es will).
   **Kein** README, keine .gitignore ankreuzen. → **Create repository**.
5. Im VS-Code-Terminal (Link von der GitHub-Seite kopieren, `DEIN-NAME` ersetzen):
   ```bash
   git remote add origin https://github.com/DEIN-NAME/m307-mediamatik-kurzquiz.git
   git push -u origin main
   ```
   Beim ersten Mal öffnet sich ein Fenster zum Einloggen bei GitHub.
6. Auf GitHub prüfen: Alle Dateien sind da, `quiz.db` fehlt (gehört so, steht in `.gitignore`).

### 4. Später Änderungen hochladen

In VS Code links auf das **Quellcode-Symbol** (Verzweigung) klicken → Nachricht eintippen → **Commit** → **Sync Changes**.

Oder im Terminal:
```bash
git add .
git commit -m "Beschreibt, was jetzt besser ist"
git push
```

### 5. Auf dem echten Handy testen

1. Im Terminal im Ordner: `php -S 0.0.0.0:8000` (Windows fragt nach der Firewall: «Zulassen»).
2. IP vom Laptop herausfinden: `ipconfig` → «IPv4-Adresse».
3. Auf dem Handy (gleiches WLAN) `http://<IPv4-Adresse>:8000` öffnen.

## Wenn es nicht klappt

| Problem | Lösung |
|---------|--------|
| «Die Fragen konnten nicht geladen werden» | Seite nicht direkt geöffnet? Immer über `start.bat` starten. |
| `winget` wird nicht gefunden | PHP von Hand: https://windows.php.net/download → «VS17 x64 Non Thread Safe» ZIP nach `C:\php` entpacken, `C:\php` in den Windows-Pfad (PATH) eintragen. |
| «Address already in use» | Das Quiz läuft schon in einem anderen Fenster. Dieses schliessen. |
