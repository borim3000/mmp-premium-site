# MMP Premium – Content Portfolio

**Team:** Naim El Amri, Robin Luijten <br>
**Modul:** Interaktive Medien 5, FH Graubünden, HS26 <br>
**Live:** https://mmp-premium.ch/ <br>

![Screenshot der Startseite](img/berge.jpg)

## Kurzbeschreibung

Die Webseite dient als eine Sammlung von Videos Bildern, welche wir im Laufe des Studiums erstellt haben. Davon sind primär die Digezz-Projekte enthalten. Nebenbei auch Content, die wir einfach so als Spass erstellt haben. Das Ziel der Seite ist, dass es für Freunde und Familie eine zentrale Sammlung unserer Inhalte gibt, da wir sonst alles auf Instagram und Youtube verteilt haben. Zusätzlich kann die Webseite auch als Portfolio für Bewerbungen dienen, falls es passt.
Damit es nicht langweilig ist, durch die Webseite zu scrollen, entschieden wir uns dafür, Minigames und Easter Eggs einzubauen. Diese werden neben anderen hidden Features per den Achievements angezeigt. Wir wollten auch, dass die Minigames ein bisschen versteckt sind, um das Erlebnis besser zu machen. Einige Features sind auch gedacht, um die Community einzubauen.

## Aufbau der Seite

| Abschnitt                           | Inhalt                                                                                                    | Scrollytelling                                                                                                                                                                     |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hero                                | Bergbild, Content Portfolio, zugeklapptes Labubuech                                                       | Parallax, Vogel wechselt zum Flugbild und fliegt ein Stück weg                                                                                                                     |
| Featured                            | ISE MAA, unser neues Format in 3 Folgen auf YouTube                                                       | Pinker Vorhang geht auf, dann gepinnt: Folgen legen sich als Kartenstapel übereinander, Folgen-Navigation links                                                                    |
| 01 L.I.F.T                          | Hopecore-Edit als eigenes MP4                                                                             | Eigener Player in Pink (Play, Zeitleiste, Ton, Vollbild); stoppt beim Wegscrollen                                                                                                  |
| 02 Berlin                           | Blockwoche, Recaps, Umfrage, Carousels, BTS, Spatzenlingo und das Projektvideo                            | Gepinnt, Galerie fährt seitwärts; Reels als Schlaufe (Klick öffnet Instagram), Carousels zum Blättern                                                                              |
| 03 Multimedia Awards 2025           | Dabei als Gäste: Recap + Voxpop als Reel (video/awards/)                                                  | Pokal, Text und Reel fliegen beim Hineinscrollen ein; Ticket «Ein Jahr später» führt zum Finale                                                                                    |
| 04 Rotterdam                        | Trailer, 2 Recaps und 3 Carousels (Beachdays, Kochen für 20 Personen)                                     | Gepinnt, Galerie fährt seitwärts; Reels als Schlaufe (Klick öffnet Instagram), Carousels zum Blättern; pinker Spatz → Flappy Spatz                                                 |
| 05 Digezz                           | Cuschinar Difficil, 6 Folgen auf YouTube, mit Illustration pro Gericht                                    | Gepinnt, Folgen fahren seitwärts, Illustrationen springen auf die Karten, Video stoppt beim Wegscrollen                                                                            |
| Finale: Multimedia Award 2026       | Nominiert mit Cuschinar Difficil, Film, Video & Animation; 17.12.2026, THE HALL Dübendorf; nicht gewonnen | Gepinnt: Umschlag öffnet sich, Karte kommt heraus; daneben Recap-Reel (Instagram), Livestream (YouTube) und Dank; Knopf «Nachträglich Duume drücke» mit Zähler (php/daumen.php)    |
| Stay tuned                          | Ausblick                                                                                                  | Satz fährt beim Scrollen durchs Bild                                                                                                                                               |
| Labubuech                           | Gästebuch als Buch-Pop-up: mit Pfeilen blättern, 2 Minuten pro Tag schreiben                              | Lesezeichen öffnet das Buch, Seiten klappen beim Blättern um                                                                                                                       |
| Flappy Spatz (seiten/flappy.html)   | Minigame mit unserem Spatz, eigene Seite                                                                  | Canvas-Spiel: pinke Säulen, Berge ziehen als Parallaxe vorbei, lokaler Rekord, Bestenliste (Top 10) mit Datenbank                                                                  |
| Spatzi Clicker (seiten/spatzi.html) | Minigame à la Cookie Clicker, erreichbar über «Mehr erfahren» im Willkommens-Pop-up                       | Spatz anklicken, Vogelwarte (10 Vögel sammeln von selbst) und Vogelfutter (10× mehr pro Klick), Spielstand im Browser, Vögel sammeln auch weiter, wenn die Seite zu ist (max. 8 h) |
| Spatzolingo (seiten/lingo.html)     | Minigame zu unserem Spatzenlingo, Link auf der Spatzenlingo-Karte im Berlin-Kapitel                       | 3 Runden: Verbinden, «Nur Spatzen wissen's» (eine von vier Übersetzungen ist echt), Satzbau mit Kärtchen; 3 Herzen, Zeit, Zertifikat mit Name, Bestzeit im Browser                 |
| Willkommen (alle Seiten)            | Pop-up beim ersten Besuch: mit Ton, am besten auf dem Laptop, keine Tracking-Cookies                      | Der Klick auf «Mit Ton» oder «Ohne Ton» erlaubt dem Browser den Ton; Lautsprecher oben rechts schaltet ihn später um                                                               |

## Technologien

| Technologie                                                         | Wofür                                                                                                     |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| HTML, CSS, JavaScript                                               | ganze Seite                                                                                               |
| [GSAP](https://gsap.com) und ScrollTrigger                          | Scrollytelling                                                                                            |
| YouTube-Einbettung (youtube-nocookie)                               | Featured, Berlin, Awards und Digezz                                                                       |
| Instagram-Einbettung (embed.js)                                     | Bereit für weitere Beiträge, im Moment nicht im Einsatz                                                   |
| [canvas-confetti](https://github.com/catdad/canvas-confetti)        | Konfetti auf der Gewinnseite                                                                              |
| Canvas 2D und Web Audio API                                         | Spiel Flappy Spatz (js/flappy.js), Ton für Punkte                                                         |
| localStorage                                                        | Achievements, Flappy-Rekord, Spatzi-Spielstand, Spatzolingo-Bestzeit, Ton an/aus (nur im eigenen Browser) |
| Eigene Schriften (fonts/, von [Fontsource](https://fontsource.org)) | Bodoni Moda, Hanken Grotesk, Unbounded, Monoton, ohne Google Fonts                                        |
| PHP (PDO) und MySQL                                                 | Labubuech: Einträge laden und speichern, Regeln prüfen                                                    |

## Ordnerstruktur

```
index.html            Portfolio (Startseite, bleibt im Hauptordner)
.htaccess             leitet alte Adressen (z. B. /flappy.html) auf seiten/ weiter
seiten/
  flappy.html         Minigame Flappy Spatz (Easter Egg)
  legacy.html         Altes Gewinnspiel (Easter Egg)
  win.html            Gewinnseite (Easter Egg)
  spatzi.html         Minigame Spatzi Clicker (Easter Egg)
  lingo.html          Minigame Spatzolingo
  datenschutz.html    Was die Website speichert und lädt
css/
  style.css           Gestaltung aller Seiten (legacy.html und win.html haben ihr CSS eingebaut)
  fonts.css           Schriften von unserem Server (statt Google Fonts)
fonts/                Schriftdateien (woff2) und ihre Lizenz (OFL.txt)
js/
  shared.js           Achievements, Meldungen und Hilfen für alle Seiten, dazu asset() für Pfade
  script.js           Scrollytelling und Easter Eggs des Portfolios
  flappy.js           Spiel Flappy Spatz mit Bestenliste
  spatzi.js           Spiel Spatzi Clicker
  lingo.js            Spiel Spatzolingo (Wörter, falsche Antworten und Sätze stehen oben in der Datei)
img/                  Bilder (img/berlin/, img/rotterdam/ für die Galerien)
video/                Videos und Poster-Bilder (video/berlin/, video/rotterdam/, video/awards/)
sound/                Sounds
php/
  config.example.php  Vorlage für config.php (Zugangsdaten, nicht im Repo)
  labubuech.php       Labubuech, Tabelle: labubuech.sql
  daumen.php          Daumen-Zähler im Finale (legt seine Tabelle selbst an)
  flappy.php          Flappy-Bestenliste (legt ihre Tabelle selbst an)
```

Pfade in JavaScript immer mit `asset("img/…")` schreiben (aus `js/shared.js`). So stimmen sie auf der Startseite und in `seiten/` gleich.

## Lokal starten

- Ohne Datenbank: Ordner in VS Code öffnen, `index.html` mit der Erweiterung «Live Server» starten. Labubuech, Daumen-Zahl und Bestenliste zeigen dann «nicht erreichbar», alles andere läuft.
- Mit PHP: im Hauptordner `php -S localhost:8000` und `http://localhost:8000` öffnen. Für Labubuech und Co. braucht es zusätzlich eine MySQL-Datenbank und `php/config.php`.

## Labubuech (PHP und Datenbank)

Das Labubuech braucht einen Server mit PHP und MySQL. Auf GitHub Pages oder mit Live Server zeigt das Buch «Gerade nicht erreichbar».

1. Tabelle anlegen: Inhalt von `php/labubuech.sql` in phpMyAdmin unter «SQL» einfügen (gibt es die Tabelle schon, passiert nichts).
2. `php/config.example.php` kopieren, die Kopie `php/config.php` nennen und Zugangsdaten, Tabellenname und einen langen Zufallstext als `salt` eintragen. `config.php` steht in der `.gitignore` und kommt nicht ins Repo.
3. Alle Dateien auf den Server laden, auch `php/config.php`.

Der Server prüft die Regeln, nicht der Browser:

- Name höchstens 24, Nachricht höchstens 280 Zeichen (passt so immer auf eine Seite), Nachricht nicht leer
- ein Eintrag pro Besucher und Tag (Schweizer Zeit). Besucher werden über ein Cookie erkannt, nicht über die IP-Adresse, weil sich im FH-WLAN alle eine IP teilen.
- gespeichert wird nur innerhalb von 2 Minuten ab dem ersten Buchstaben (mit 15 Sekunden Puffer)

Einen Eintrag ausblenden: in phpMyAdmin bei diesem Eintrag `hidden` auf `1` setzen.

### Daumen-Zähler im Finale

Nutzt die gleiche `php/config.php` und das gleiche Besucher-Cookie wie das Labubuech.

Die Tabelle `daumen` legt `php/daumen.php` beim ersten Aufruf selbst an. Soll sie anders heissen, in `config.php` zusätzlich `'table_daumen' => 'name'` eintragen.

Jeder Browser zählt einmal. Ohne PHP (z. B. mit Live Server) funktioniert der Knopf trotzdem, nur ohne Zahl.

Zum Testen nochmals schreiben: im Browser die Cookies der Seite löschen, dann gilt man als neuer Besucher.

### Bestenliste bei Flappy Spatz

Nutzt die gleiche `php/config.php` und das gleiche Besucher-Cookie wie das Labubuech. Die Tabelle `flappy` legt `php/flappy.php` beim ersten Aufruf selbst an (anderer Name: `'table_flappy' => 'name'` in `config.php`).

- Pro Browser eine Zeile mit dem besten Ergebnis. Der Name (höchstens 16 Zeichen) wird einmal eingegeben und im Browser gemerkt, danach kommt jeder neue Rekord automatisch in die Liste.
- Gegen Schummeln: Jede Runde meldet beim Start dem Server, dass es losgeht. Gespeichert wird nur eine Runde, die der Server kennt, nur einmal, und nur wenn genug Zeit vergangen ist (erste Säule 2,5 s, jede weitere 0,8 s). Ganz verhindern lässt sich Schummeln bei einem Spiel im Browser nie.
- Einen Eintrag ausblenden (z. B. ein unpassender Name): in phpMyAdmin bei diesem Eintrag `hidden` auf `1` setzen.
- Ohne PHP (z. B. mit Live Server) läuft das Spiel normal, die Liste zeigt «gerade nicht erreichbar».

## Willkommen, Ton und Datenschutz

- Das Willkommens-Pop-up kommt von selbst nur beim ersten Besuch. Danach öffnet es «Cookies» im Footer nochmals (dort ist auch der Weg zum Spatzi Clicker). Den Spatzi Clicker verlinkt ausserdem die Datenschutz-Seite.
- Browser spielen Ton erst nach einem Klick auf der Seite ab. Der Klick im Pop-up erledigt das beim ersten Besuch; bei späteren Besuchen gibt es bis zum ersten Klick keinen Ton.
- Ton aus gilt für alle Sounds (gespeichert unter `mmp_sound`). Neue Sounds im Code immer erst mit `soundAllowed()` prüfen.
- `seiten/datenschutz.html` nachführen, wenn neue Cookies, Speicher oder externe Dienste dazukommen.

## Easter Eggs (Liste für die Dozierenden)

Ein Klick auf den Zähler oben rechts (Stern) öffnet die Übersicht aller Achievements: gefundene mit Beschreibung, offene mit einem Tipp. Gespeichert wird im Browser (localStorage). Sind alle gefunden, kann man sie dort mit «Achievements nochmal neu suchen» (mit Bestätigung) zurücksetzen. Beim Finden erscheint unten links eine Meldung und es spielt `sound/achievement.mp3`.

| Easter Egg     | Wo                         | Auslöser                                                                                             | Achievement       |
| -------------- | -------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------- |
| Faahhhh-Button | Footer                     | Pinken Knopf «Nicht drücken» drücken                                                                 | FAAHHHH           |
| Piep           | Jeder goldene Vogel        | Anklicken, jedes Piepen ist etwas anders hoch                                                        | –                 |
| Geheimfoto     | Jeder goldene Vogel        | Innerhalb von 1,5 Sekunden fünfmal anklicken                                                         | Geheimfoto        |
| Ganz unten     | Ende der Seite             | Bis zum Footer scrollen                                                                              | Ganz unten        |
| Legacy         | Footer                     | Dreimal auf den Schriftzug «MMP PREMIUM» klicken, öffnet einen neuen Tab                             | Legacy            |
| Jackpot        | seiten/legacy.html         | «Gewinnspiel hier drücken», Gewinnchance 1 %                                                         | Jackpot           |
| Buttadawg      | seiten/legacy.html         | Bild rechts: darüberfahren und anklicken                                                             | –                 |
| Labubuech      | Hero links und am Ende     | Am pinken Lesezeichen ziehen (Klick auf den Deckel lässt es wackeln)                                 | –                 |
| Flappy Spatz   | Pinker Spatz bei Rotterdam | Innerhalb von 1,5 Sekunden fünfmal anklicken, führt zum Spiel                                        | Flappy Spatz      |
| Vielflieger    | seiten/flappy.html         | 10 Punkte schaffen                                                                                   | Vielflieger       |
| Daumen         | Finale (Award 2026)        | Knopf «Nachträglich Duume drücke» drücken                                                            | Daumen gedrückt   |
| Klick-Cursor   | ISE MAA (Featured)         | Maus auf den tippenden Pixel-Zeiger: rastet aus, mit Ton                                             | –                 |
| Spatzi Clicker | Willkommens-Pop-up         | Beim Cookie-Hinweis auf «Mehr erfahren» klicken (Pop-up auch über «Cookies» im Footer)               | Krümelmonster     |
| Millionär      | seiten/spatzi.html         | Eine Million Spatzen sammeln                                                                         | Spatzen-Millionär |
| Regenbogenwurm | seiten/spatzi.html         | Taucht alle 1–3 Minuten auf: anklicken, 30 Sekunden lang zählt alles 10-mal (`?regenbogen` = sofort) | Regenbogenjäger   |
| Spatzolingo    | Berlin, Spatzenlingo-Karte | «Teste dein Spatzenlingo» und die Lektion mit mindestens einem Herz schaffen                         | Lingo-Spatz       |
| _weitere_      |                            |                                                                                                      |                   |

## Learnings

- Da wir den technischen Teil der Webseite primär mit Claude erstellten, war es sehr wichtig und hilfreich, zuerst sämtliche Features detailliert auf Figma aufzufassen. Das hilf uns, dass die KI keine Features halluzinierte und dass es dann auch so aussah, wie wir es uns vorstellten, anstatt ein Design der KI. Die KI war natürlich dafür ein sehr hilfreiches Tool, um die geplanten Features einfach und zeiteffizient einzubauen. Auch die Minigames wären ohne Nutzung von KI gar nicht möglich gewesen. Trotz der Nutzung von KI versuchten wir, den Code dennoch zu verstehen, damit wir wissen, was wir hier genau bauen. <br>
  Wir konnten die gelernten Skills aus vorherigen IM-Kursen gut wiederverwenden, vor allem bei dem Feature, das in Verbindung zur Datenbank stand.

## Schwierigkeiten

- Das Schwierigste war, eine gute Reihenfolge der Feature-Implementation zu finden. Wir hatten am Anfang eine lange Liste von gewollten Features. Sobald wir ein Gerüst der Seite hatten und der technische Aspekt funktionierte, war es mehr oder weniger ein Abklappern dieser Liste, bis wir happy mit dem Produkt waren. <br>
  An einem Punkt in der Entwicklung konnte Robin mit Google Gemini keine Features mehr bauen, da die KI nur fehlerhaften Code oder Halluzinationen lieferte. Das machte die Entwicklung zuerst extrem holperig und dann etwas langsamer, sobald sich Robin mehr auf Quality Control, das Backend und das Design von Features fokussierte, während Naim mit Claude den Code erstellte.

## Verwendung von KI

Der Code wurde grösstenteils von Claude generiert. Wir haben den Code immer in Bausteinen aufgebaut und konnten so möglichst stark die Kontrolle über den Aufbau der Webseite in unserem Sinn behalten, ohne dass die KI etwas machte, was wir nicht wollten. Mehrere Revisionen und Anpassungen von minimen Details sorgten dafür, dass unsere Vision komplett entstanden ist. <br>
Der wiederkehrende goldene Vogel ist auch KI-generiert. Dieser ist jedoch unser "Logo" seit längerem. <br>
Claude schrieb parallel mit dem Code auch das ReadMe, um die Implementierung von Features zu tracken. Das ReadMe wurde jedoch von uns überprüft und angepasst, falls es nötig war. Die Kurzbeschreibung, Learnings, Schwierigkeiten und Verwendung von KI wurde komplett von uns selbst verfasst.

## Ressourcen

- [GSAP ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/)
- Schriften: Bodoni Moda, Hanken Grotesk, Unbounded, Monoton (SIL Open Font License, Dateien von [Fontsource](https://fontsource.org), Lizenz in `fonts/OFL.txt`)
- _weitere Tutorials, Bilder, Sounds mit Quelle_
