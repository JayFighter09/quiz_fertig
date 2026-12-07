<?php
// Verbindung zur SQLite-Datenbank über PDO.
// __DIR__ = Ordner dieser Datei: Der Pfad stimmt, egal von wo PHP startet.

function verbindeDatenbank(): PDO
{
    $pdo = new PDO('sqlite:' . __DIR__ . '/quiz.db');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $pdo->exec('PRAGMA foreign_keys = ON'); // gilt pro Verbindung
    return $pdo;
}

// Gibt JSON mit Statuscode aus und beendet das Skript.
function antworte(int $status, array $daten): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($daten, JSON_UNESCAPED_UNICODE);
    exit;
}
