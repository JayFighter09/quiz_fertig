<?php
// Nimmt das Quiz entgegen, prüft alles, wertet aus und speichert.
// Die Prüfung im Browser ist nur Komfort: Was gespeichert wird, entscheidet diese Datei.
require __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    antworte(405, ['ok' => false, 'meldung' => 'Bitte das Formular verwenden.']);
}

$fehler = [];

// ---------- Eingaben lesen ----------
$name     = trim($_POST['name'] ?? '');
$vorname  = trim($_POST['vorname'] ?? '');
$mail     = trim($_POST['mail'] ?? '');
$lehrjahr = filter_var($_POST['lehrjahr'] ?? '', FILTER_VALIDATE_INT,
    ['options' => ['min_range' => 1, 'max_range' => 4]]);

// ---------- Persönliche Angaben prüfen ----------
if (mb_strlen($name) > 100) {
    $fehler['name'] = 'Der Name darf höchstens 100 Zeichen haben.';
}
if (mb_strlen($vorname) > 100) {
    $fehler['vorname'] = 'Der Vorname darf höchstens 100 Zeichen haben.';
}
if (!filter_var($mail, FILTER_VALIDATE_EMAIL)) {
    $fehler['mail'] = 'Bitte gib eine gültige E-Mail-Adresse ein.';
}
if ($lehrjahr === false) {
    $fehler['lehrjahr'] = 'Bitte wähle dein Lehrjahr (1 bis 4).';
}

try {
    $pdo = verbindeDatenbank();

    // ---------- Antworten prüfen ----------
    // Jede Frage braucht eine Antwort, die wirklich zu dieser Frage gehört.
    $fragen = $pdo->query('SELECT frageID FROM fragen ORDER BY frageID')->fetchAll(PDO::FETCH_COLUMN);
    $suche  = $pdo->prepare('SELECT korrekt FROM antworten WHERE antwortID = :a AND frageID = :f');

    $gewaehlt = [];
    $punkte   = 0;
    foreach ($fragen as $frageId) {
        $feld = 'f' . $frageId;
        $antwortId = filter_var($_POST[$feld] ?? '', FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($antwortId === false) {
            $fehler[$feld] = "Bitte beantworte Frage $frageId.";
            continue;
        }
        $suche->execute([':a' => $antwortId, ':f' => $frageId]);
        $korrekt = $suche->fetchColumn();
        if ($korrekt === false) {
            $fehler[$feld] = "Diese Antwort gibt es bei Frage $frageId nicht.";
            continue;
        }
        $gewaehlt[$frageId] = $antwortId;
        $punkte += (int) $korrekt;
    }

    if ($fehler) {
        antworte(422, [
            'ok'      => false,
            'meldung' => 'Bitte prüfe deine Angaben:',
            'fehler'  => $fehler,
        ]);
    }

    // ---------- Speichern (Prepared Statements gegen SQL-Injection) ----------
    $pdo->beginTransaction();
    $stmt = $pdo->prepare('INSERT INTO ergebnisse (name, vorname, mail, lehrjahr, punkte)
                           VALUES (:name, :vorname, :mail, :lehrjahr, :punkte)');
    $stmt->execute([
        ':name'     => $name !== '' ? $name : null,
        ':vorname'  => $vorname !== '' ? $vorname : null,
        ':mail'     => $mail,
        ':lehrjahr' => $lehrjahr,
        ':punkte'   => $punkte,
    ]);
    $ergebnisId = (int) $pdo->lastInsertId();

    $stmt = $pdo->prepare('INSERT INTO gegebene_antworten (ergebnisID, frageID, antwortID)
                           VALUES (:e, :f, :a)');
    foreach ($gewaehlt as $frageId => $antwortId) {
        $stmt->execute([':e' => $ergebnisId, ':f' => $frageId, ':a' => $antwortId]);
    }
    $pdo->commit();

    // Lösungen erst nach dem Speichern mitschicken.
    $loesung = [];
    foreach ($pdo->query('SELECT frageID, antwortID FROM antworten WHERE korrekt = 1') as $zeile) {
        $loesung[$zeile['frageID']] = (int) $zeile['antwortID'];
    }

    $anzahl = count($fragen);
    antworte(201, [
        'ok'      => true,
        'meldung' => "Danke! Du hast $punkte von $anzahl Punkten. Dein Ergebnis ist gespeichert.",
        'id'      => $ergebnisId,
        'punkte'  => $punkte,
        'max'     => $anzahl,
        'loesung' => $loesung,
    ]);
} catch (PDOException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log($e->getMessage()); // Details nur im Server-Log
    antworte(500, ['ok' => false, 'meldung' => 'Speichern hat nicht geklappt. Bitte versuche es später nochmals.']);
}
