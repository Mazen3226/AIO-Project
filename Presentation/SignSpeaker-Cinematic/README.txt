SignSpeaker - interactive 3D presentation
=========================================

HOW TO RUN
  1. Double-click "Start Presentation.cmd".
     A small window opens (a local server) and the presentation opens by itself.
  2. Click once, or press any arrow key, to begin. It goes full screen.
  3. Keep the small window open while presenting. Close it when you are done.

  No installation and no internet connection are needed. Windows, with Microsoft Edge or Google Chrome.
  Opening index.html directly does not work: use the launcher.

CONTROLS
  Right arrow / Space / Page Down / click / clicker   next
  Left arrow / Page Up / right-click                  back
  Drag the glove or the Vision Box (slide 3)          turn it
  R                                                   full 360 turn (slide 3), or replay the test video (slide 11)
  Home / End                                          first / last slide
  F  full screen      P  pause      B  black screen
  Move the mouse to show the slide bar at the bottom, then click a part to jump to that slide.
  Open one slide directly: add ?slide=7 to the address.

THE 15 SLIDES
   1 Introduction            6 Circuit design              11 Real testing (your video)
   2 The problem             7 CAD design in SolidWorks    12 Features
   3 Project overview        8 System architecture         13 Vision Box
   4 Objectives              9 Software                    14 LCD display
   5 Hardware components    10 Recognition and training    15 Closing

ACCURACY NOTES
  - The 3D models follow the project's SolidWorks images. The glove's board is drawn compact, at about 80% of
    real scale next to the hand.
  - Pin numbers, the 25 Hz rate, 3 nearest neighbours, 60% confidence and the 2.8 s pause come from the
    project's own firmware and documentation.
  - The dashboard picture on slide 12 was recorded with the simulator input.

FILES
  index.html, js/   the presentation          seq/     rendered 3D shots
  media/            the real test video       img/     component, CAD and dashboard pictures
  fonts/            typefaces                 CREDITS.txt  licences
