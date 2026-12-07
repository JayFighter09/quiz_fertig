<?php
// Erzeugt quiz.db aus schema.sql (geht auch ohne sqlite3-Programm).
// Aufruf im Terminal:  php datenbank-erstellen.php
// Mit --wenn-noetig (so ruft es start.bat auf): nur neu erstellen, wenn quiz.db fehlt
// oder schema.sql eine neuere Version hat (PRAGMA user_version). Sonst bleiben die Ergebnisse.
require __DIR__ . '/db.php';

$schema  = file_get_contents(__DIR__ . '/schema.sql');
preg_match('/PRAGMA user_version = (\d+)/', $schema, $treffer);
$version = (int) ($treffer[1] ?? 0);

$pdo = verbindeDatenbank();
$aktuell = (int) $pdo->query('PRAGMA user_version')->fetchColumn();

if (in_array('--wenn-noetig', $argv, true) && $aktuell === $version) {
    echo "quiz.db ist aktuell (Version $version).\n";
    exit;
}

$pdo->exec($schema);
$anzahl = $pdo->query('SELECT COUNT(*) FROM fragen')->fetchColumn();
echo "quiz.db erstellt (Version $version): $anzahl Fragen geladen.\n";
