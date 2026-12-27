@echo off
rem Startet das Spiel in einem eigenen Browserfenster, damit Steam den Controller an das Spiel weitergibt.
rem Diese Datei in Steam als "Steam-fremdes Spiel" hinzufuegen und dort starten.
set "B=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%B%" set "B=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
set "S=%~dp0index.html"
set "S=%S:\=/%"
set "S=%S: =%%20%"
start "" /wait "%B%" --user-data-dir="%LOCALAPPDATA%\RechtsVorLinks" --no-first-run --start-fullscreen --app="file:///%S%"
