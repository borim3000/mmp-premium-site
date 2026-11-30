<?php
/* Vorlage für php/config.php
   1. Diese Datei kopieren und die Kopie config.php nennen (gleicher Ordner).
   2. Zugangsdaten von Hostpoint eintragen (Control Panel → Datenbanken).
   3. config.php kommt NICHT ins Repo (steht in .gitignore), nur direkt auf den Server laden.
   Gilt für Labubuech, Daumen-Zähler und Flappy-Bestenliste. */

return [
    'db_host' => 'localhost',
    'db_name' => 'datenbankname',
    'db_user' => 'benutzername',
    'db_pass' => 'passwort',

    'table' => 'labubuech',          // Tabelle fürs Labubuech (siehe labubuech.sql)
    // 'table_daumen' => 'daumen',   // nur nötig, wenn die Tabelle anders heisst
    // 'table_flappy' => 'flappy',   // nur nötig, wenn die Tabelle anders heisst

    // Langer Zufallstext, einmal festlegen und nicht mehr ändern
    // (sonst gelten alle als neue Besucher und könnten nochmals schreiben bzw. drücken)
    'salt' => 'hier-einen-langen-zufallstext-einfuegen',

    // 'debug' => true,              // nur zum Fehlersuchen: zeigt die genaue Fehlermeldung
];
