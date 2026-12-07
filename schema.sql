-- Mediamatik-Kurzquiz · Datenbankschema
-- Erzeugen mit:  sqlite3 quiz.db < schema.sql

PRAGMA foreign_keys = ON;
-- Version des Schemas: bei jeder Änderung um 1 erhöhen, dann erstellt start.bat die Datenbank neu
PRAGMA user_version = 2;

DROP TABLE IF EXISTS gegebene_antworten;
DROP TABLE IF EXISTS ergebnisse;
DROP TABLE IF EXISTS antworten;
DROP TABLE IF EXISTS fragen;

-- typ: 'auswahl' = eine Antwort anklicken, 'regler' = Zahl mit dem Schieberegler einstellen
CREATE TABLE fragen (
    frageID        INTEGER PRIMARY KEY,
    text           TEXT NOT NULL,
    thema          TEXT NOT NULL,
    typ            TEXT NOT NULL DEFAULT 'auswahl' CHECK (typ IN ('auswahl', 'regler')),
    regler_min     INTEGER,
    regler_max     INTEGER,
    regler_loesung INTEGER
);

CREATE TABLE antworten (
    antwortID INTEGER PRIMARY KEY,
    frageID   INTEGER NOT NULL REFERENCES fragen(frageID),
    text      TEXT NOT NULL,
    korrekt   INTEGER NOT NULL DEFAULT 0 CHECK (korrekt IN (0, 1))
);

CREATE TABLE ergebnisse (
    ergebnisID  INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT,
    vorname     TEXT,
    mail        TEXT NOT NULL,
    lehrjahr    INTEGER NOT NULL CHECK (lehrjahr BETWEEN 1 AND 4),
    selbsteinschaetzung INTEGER NOT NULL CHECK (selbsteinschaetzung BETWEEN 1 AND 10),
    gefallen    INTEGER CHECK (gefallen BETWEEN 1 AND 5),   -- freiwillig, darum NULL erlaubt
    punkte      INTEGER NOT NULL,
    max_punkte  INTEGER NOT NULL,
    erstellt_am TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE TABLE gegebene_antworten (
    ergebnisID INTEGER NOT NULL REFERENCES ergebnisse(ergebnisID),
    frageID    INTEGER NOT NULL REFERENCES fragen(frageID),
    antwortID  INTEGER REFERENCES antworten(antwortID),   -- bei Auswahl-Fragen
    wert       INTEGER,                                  -- bei Regler-Fragen
    punkte     INTEGER NOT NULL CHECK (punkte IN (0, 1)),
    CHECK (antwortID IS NOT NULL OR wert IS NOT NULL),
    PRIMARY KEY (ergebnisID, frageID)
);

INSERT INTO fragen (frageID, text, thema) VALUES
 (1, 'Mit welchem Programm bearbeitet man typischerweise Fotos?', 'Bild'),
 (2, 'Welche Taste macht unter Windows den letzten Schritt rückgängig?', 'Computer'),
 (3, 'Wofür steht «www» in einer Webadresse?', 'Web'),
 (4, 'Welche dieser Dateien ist ein Video?', 'Video'),
 (5, 'Wofür braucht man beim Filmen ein Stativ?', 'Video'),
 (6, 'Welche Farbe entsteht, wenn man Blau und Gelb mischt?', 'Gestaltung'),
 (7, 'Welches Format ist hochkant?', 'Social Media'),
 (8, 'Was ist ein Logo?', 'Marketing');

INSERT INTO fragen (frageID, text, thema, typ, regler_min, regler_max, regler_loesung) VALUES
 (9,  'Aus wie vielen Grundfarben besteht RGB?', 'Bild', 'regler', 1, 10, 3),
 (10, 'Wie viele Farben hat ein Regenbogen?', 'Gestaltung', 'regler', 1, 12, 7);

INSERT INTO antworten (antwortID, frageID, text, korrekt) VALUES
 (1, 1, 'Excel', 0), (2, 1, 'Photoshop', 1), (3, 1, 'Outlook', 0), (4, 1, 'Teams', 0),
 (5, 2, 'Ctrl + P', 0), (6, 2, 'Ctrl + S', 0), (7, 2, 'Ctrl + Z', 1), (8, 2, 'Ctrl + A', 0),
 (9, 3, 'World Wide Web', 1), (10, 3, 'Wir Wollen Wissen', 0),
 (11, 3, 'Web Welt Weit', 0), (12, 3, 'Wireless Web Window', 0),
 (13, 4, 'ferien.jpg', 0), (14, 4, 'ferien.mp4', 1), (15, 4, 'ferien.mp3', 0), (16, 4, 'ferien.docx', 0),
 (17, 5, 'Damit der Ton besser wird', 0), (18, 5, 'Damit die Kamera ruhig steht', 1),
 (19, 5, 'Damit das Bild farbiger wird', 0), (20, 5, 'Damit der Akku länger hält', 0),
 (21, 6, 'Grün', 1), (22, 6, 'Rot', 0), (23, 6, 'Orange', 0), (24, 6, 'Violett', 0),
 (25, 7, 'Ein YouTube-Video', 0), (26, 7, 'Ein Kinofilm', 0),
 (27, 7, 'Eine Instagram-Story', 1), (28, 7, 'Eine PowerPoint-Folie', 0),
 (29, 8, 'Ein Zeichen, an dem man eine Firma oder Marke erkennt', 1),
 (30, 8, 'Eine Schriftart für lange Texte', 0),
 (31, 8, 'Ein Dateiformat für Fotos', 0),
 (32, 8, 'Ein Programm zum Schneiden von Videos', 0);
