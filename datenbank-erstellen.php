<?php
// Erzeugt quiz.db aus schema.sql (geht auch ohne sqlite3-Programm).
// Aufruf im Terminal:  php datenbank-erstellen.php
require __DIR__ . '/db.php';

$pdo = verbindeDatenbank();
$pdo->exec(file_get_contents(__DIR__ . '/schema.sql'));
$anzahl = $pdo->query('SELECT COUNT(*) FROM fragen')->fetchColumn();
echo "quiz.db erstellt: $anzahl Fragen geladen.\n";
