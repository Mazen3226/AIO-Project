SignSpeaker - Cinematic Defense (offline copy)
==============================================

HOW TO RUN
  1. Double-click "Start Presentation.cmd".
     A small window opens (the local server) and the presentation opens in your browser.
  2. Press F for full screen.
  3. Keep the small window open while presenting. Close it when you are done.

  Nothing needs to be installed and no internet connection is needed.
  Use Microsoft Edge or Google Chrome (both support WebGL).
  Opening index.html directly by double-click does NOT work: browsers block
  3D modules on file:// pages, which is why the launcher exists.

  Alternative if you have Python:  python -m http.server 8765   (in this folder)
  then open http://localhost:8765/

CONTROLS
  Right arrow / Down / Page Down / Space / Enter / clicker  - next chapter
  Left arrow / Up / Page Up / Backspace / clicker          - previous chapter
  Click on the 3D view = next,  right-click = previous
  Home / End = first / last chapter
  F = full screen,  H = hide the on-screen controls
  Add ?quality=low to the address if the computer is slow.

EDIT THE CREDITS
  Open index.html in a text editor and find SIGNSPEAKER_CONFIG near the top:
    team: '[Team member names]', supervisor: '[Supervisor name]', year: '[Academic year]'
  Replace the text in quotes, save, and reload the page.

NOTES ON ACCURACY
  - 3D parts are representations of the real components, modelled from the
    prototype photo and the SolidWorks files.
  - The MPU6050 is not visible in the prototype photo; its position on the board
    is an estimate. The 5 V boost module and the Li-Po -> boost -> ESP32 power path
    are inferred from the photo.
  - DFPlayer Mini + speaker are shown as red outlines because they are planned,
    not built.
  - The dashboard video on the laptop was recorded with the simulator input.
  - Accuracy figures are the leave-one-out results from the project's own data.

FILES
  index.html, js/      the presentation
  vendor/three/        three.js r170 (MIT licence, header in three.module.js)
  fonts/               Archivo font (SIL Open Font License, fonts/OFL.txt)
  assets/              project photos, CAD renders, demo videos,
                       hand model licence (MIT, assets/LICENSE-hand-model.md)
  serve.ps1            the local server used by "Start Presentation.cmd"
