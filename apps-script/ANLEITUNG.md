# Gemeinsamer Speicher ohne Claude-Login (ca. 10 Minuten)

Damit du und der Filialleiter auf euren Handys dieselben Zählungen seht, landen die Daten in einem Google Sheet. Ihr müsst es nie öffnen, die App schreibt und liest es selbst. Excel-Export bleibt wie gehabt.

## 1. Google Sheet anlegen
1. Auf https://sheets.google.com ein neues, leeres Sheet erstellen, z. B. „Stock Count Daten“.
2. Menü **Erweiterungen → Apps Script**.
3. Den ganzen Inhalt von `google-apps-script.gs` hineinkopieren (den Beispielcode vorher löschen).
4. In der Zeile `const PASSWORD = "CHANGE-ME";` euer Passwort eintragen, z. B. `const PASSWORD = "Beere-2026";`. Speichern (Diskettensymbol).

## 2. Als Web-App freigeben
1. Oben rechts **Bereitstellen → Neue Bereitstellung**.
2. Beim Zahnrad **Web-App** wählen.
3. „Ausführen als“: **Ich**. „Zugriff“: **Jeder**.
4. **Bereitstellen**, Google-Konto bestätigen (bei „Google hat diese App nicht überprüft“: Erweitert → Weiter zu … → Zulassen; es ist dein eigenes Script).
5. Die **Web-App-URL** kopieren (beginnt mit `https://script.google.com/macros/s/…/exec`) und mir schicken. Das Passwort brauche ich nicht.

## 3. Website online stellen
Ich trage die URL in die App ein. Danach lädst du die Dateien aus diesem Ordner wie in `HOW-TO-PUBLISH.md` beschrieben auf GitHub Pages hoch (oder sagst mir, wenn ich das übernehmen soll).

## 4. Die bisherigen Zählungen mitnehmen
1. In der Claude-Version (alter Link): **History → Backup of all data (file)**.
2. In der neuen Website: Passwort eingeben → **Products → Load list → Load a backup file (.json)** → Datei wählen.

Danach öffnen du und der Filialleiter nur noch den Website-Link, Passwort einmal eingeben, fertig. Auf dem iPhone über „Teilen → Zum Home-Bildschirm“ wie eine App ablegen.
