<?php
// Liefert alle Fragen als JSON (ohne die richtige Lösung).
// Auswahl-Fragen mit ihren Antworten, Regler-Fragen mit Minimum und Maximum.
require __DIR__ . '/db.php';

try {
    $pdo = verbindeDatenbank();
    $fragen = $pdo->query('SELECT frageID, text, thema, typ, regler_min, regler_max
                           FROM fragen ORDER BY frageID')->fetchAll();
    $stmt = $pdo->prepare('SELECT antwortID, text FROM antworten WHERE frageID = :id ORDER BY antwortID');
    foreach ($fragen as &$frage) {
        if ($frage['typ'] === 'auswahl') {
            $stmt->execute([':id' => $frage['frageID']]);
            $frage['antworten'] = $stmt->fetchAll();
            unset($frage['regler_min'], $frage['regler_max']);
        }
    }
    unset($frage);
    antworte(200, ['ok' => true, 'fragen' => $fragen]);
} catch (PDOException $e) {
    error_log($e->getMessage());
    antworte(500, ['ok' => false, 'meldung' => 'Die Fragen konnten nicht geladen werden.']);
}
