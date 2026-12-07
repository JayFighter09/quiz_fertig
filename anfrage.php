<?php
// Nimmt das Quiz entgegen, prüft alles, wertet aus und speichert.
// Die Prüfung im Browser ist nur Komfort: Was gespeichert wird, entscheidet diese Datei.
require __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    antworte(405, ['ok' => false, 'meldung' => 'Bitte das Formular verwenden.']);
}

$fehler = [];

// Hilfsfunktion: ganze Zahl in einem Bereich, sonst false
function zahlZwischen($wert, int $min, int $max)
{
    return filter_var($wert, FILTER_VALIDATE_INT, ['options' => ['min_range' => $min, 'max_range' => $max]]);
}

// ---------- Eingaben lesen ----------
$name     = trim($_POST['name'] ?? '');
$vorname  = trim($_POST['vorname'] ?? '');
$mail     = trim($_POST['mail'] ?? '');
$lehrjahr = zahlZwischen($_POST['lehrjahr'] ?? '', 1, 4);
$selbst   = zahlZwischen($_POST['selbsteinschaetzung'] ?? '', 1, 10);
$gefallenRoh = trim($_POST['gefallen'] ?? '');
$gefallen = $gefallenRoh === '' ? null : zahlZwischen($gefallenRoh, 1, 5); // freiwillig

// ---------- Persönliche Angaben prüfen ----------
if (mb_strlen($vorname) > 100) {
    $fehler['vorname'] = 'Der Vorname darf höchstens 100 Zeichen haben.';
}
if (mb_strlen($name) > 100) {
    $fehler['name'] = 'Der Name darf höchstens 100 Zeichen haben.';
}
if (!filter_var($mail, FILTER_VALIDATE_EMAIL)) {
    $fehler['mail'] = 'Bitte gib eine gültige E-Mail-Adresse ein.';
}
if ($lehrjahr === false) {
    $fehler['lehrjahr'] = 'Bitte wähle dein Lehrjahr (1 bis 4).';
}
if ($selbst === false) {
    $fehler['selbsteinschaetzung'] = 'Bitte schätze mit dem Regler ein, wie gut du dich auskennst (1 bis 10).';
}
if ($gefallen === false) {
    $fehler['gefallen'] = 'Beim Gefallen geht nur 1 bis 5.';
}

try {
    $pdo = verbindeDatenbank();

    // ---------- Antworten prüfen und auswerten ----------
    $fragen = $pdo->query('SELECT frageID, typ, regler_min, regler_max, regler_loesung
                           FROM fragen ORDER BY frageID')->fetchAll();
    $suche  = $pdo->prepare('SELECT korrekt FROM antworten WHERE antwortID = :a AND frageID = :f');

    $gewaehlt = [];
    $punkte   = 0;
    foreach ($fragen as $index => $frage) {
        $nr    = $index + 1;
        $feld  = 'f' . $frage['frageID'];
        $wert  = $_POST[$feld] ?? '';

        if ($frage['typ'] === 'regler') {
            $min = (int) $frage['regler_min'];
            $max = (int) $frage['regler_max'];
            $zahl = zahlZwischen($wert, $min, $max);
            if ($zahl === false) {
                $fehler[$feld] = "Bitte stell bei Frage $nr den Regler ein ($min bis $max).";
                continue;
            }
            $richtig = (int) ($zahl === (int) $frage['regler_loesung']);
            $gewaehlt[$frage['frageID']] = ['antwort' => null, 'wert' => $zahl, 'punkte' => $richtig];
        } else {
            $antwortId = zahlZwischen($wert, 1, PHP_INT_MAX);
            if ($antwortId === false) {
                $fehler[$feld] = "Bitte beantworte Frage $nr.";
                continue;
            }
            // Die Antwort muss wirklich zu dieser Frage gehören.
            $suche->execute([':a' => $antwortId, ':f' => $frage['frageID']]);
            $korrekt = $suche->fetchColumn();
            if ($korrekt === false) {
                $fehler[$feld] = "Diese Antwort gibt es bei Frage $nr nicht.";
                continue;
            }
            $richtig = (int) $korrekt;
            $gewaehlt[$frage['frageID']] = ['antwort' => $antwortId, 'wert' => null, 'punkte' => $richtig];
        }
        $punkte += $richtig;
    }

    if ($fehler) {
        antworte(422, [
            'ok'      => false,
            'meldung' => 'Bitte prüfe deine Angaben:',
            'fehler'  => $fehler,
        ]);
    }

    // ---------- Speichern (Prepared Statements gegen SQL-Injection) ----------
    $anzahl = count($fragen);
    $pdo->beginTransaction();
    $stmt = $pdo->prepare('INSERT INTO ergebnisse
            (name, vorname, mail, lehrjahr, selbsteinschaetzung, gefallen, punkte, max_punkte)
            VALUES (:name, :vorname, :mail, :lehrjahr, :selbst, :gefallen, :punkte, :max)');
    $stmt->execute([
        ':name'     => $name !== '' ? $name : null,
        ':vorname'  => $vorname !== '' ? $vorname : null,
        ':mail'     => $mail,
        ':lehrjahr' => $lehrjahr,
        ':selbst'   => $selbst,
        ':gefallen' => $gefallen,
        ':punkte'   => $punkte,
        ':max'      => $anzahl,
    ]);
    $ergebnisId = (int) $pdo->lastInsertId();

    $stmt = $pdo->prepare('INSERT INTO gegebene_antworten (ergebnisID, frageID, antwortID, wert, punkte)
                           VALUES (:e, :f, :a, :w, :p)');
    foreach ($gewaehlt as $frageId => $g) {
        $stmt->execute([':e' => $ergebnisId, ':f' => $frageId, ':a' => $g['antwort'],
                        ':w' => $g['wert'], ':p' => $g['punkte']]);
    }
    $pdo->commit();

    // Lösungen erst nach dem Speichern mitschicken.
    $loesung = [];
    foreach ($pdo->query('SELECT frageID, antwortID FROM antworten WHERE korrekt = 1') as $zeile) {
        $loesung[$zeile['frageID']] = (int) $zeile['antwortID'];
    }
    foreach ($fragen as $frage) {
        if ($frage['typ'] === 'regler') {
            $loesung[$frage['frageID']] = (int) $frage['regler_loesung'];
        }
    }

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
