<?php
// Liefert alle Fragen mit Antworten als JSON (ohne die richtige Lösung).
require __DIR__ . '/db.php';

try {
    $pdo = verbindeDatenbank();
    $fragen = $pdo->query('SELECT frageID, text, thema FROM fragen ORDER BY frageID')->fetchAll();
    $stmt = $pdo->prepare('SELECT antwortID, text FROM antworten WHERE frageID = :id ORDER BY antwortID');
    foreach ($fragen as &$frage) {
        $stmt->execute([':id' => $frage['frageID']]);
        $frage['antworten'] = $stmt->fetchAll();
    }
    unset($frage);
    antworte(200, ['ok' => true, 'fragen' => $fragen]);
} catch (PDOException $e) {
    error_log($e->getMessage());
    antworte(500, ['ok' => false, 'meldung' => 'Die Fragen konnten nicht geladen werden.']);
}
