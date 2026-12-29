/* =====================================================================
 *  ❤️  THIS IS THE ONLY FILE YOU NEED TO EDIT  ❤️
 *  Save the file, then refresh the page. (No restart needed on your computer.)
 *  Keep the quotes and the commas exactly where they are.
 *  Visitors can never download this file.
 * ===================================================================== */

module.exports = {

  // ---------- TITLE ----------v
  title: "Happy New Year Babe ❤️",

  // ---------- COUNTDOWN ----------
  // Format: "YEAR-MONTH-DAYTHOUR:MINUTE:SECOND" (24-hour clock)
  countdownTarget: "2028-01-01T00:00:00",
  timeZone: "Africa/Cairo",

  // ---------- PASSWORD ----------
  // The password is NOT written here (that would not be safe).
  // To set it, open the VS Code terminal and run:   npm run set-password
  // "Remember me": false = the password is asked on every visit.
  allowRememberMe: false,
  rememberMeDays: 30,

  // ---------- PHOTOS  (put files in:  media/photos/ ) ----------
  // Leave the list empty [] to show EVERY photo in the folder, sorted by name.
  // Or list them to choose the order and add captions, like this:
  //   photos: [
  //     { file: "first-date.jpg", caption: "Our first date" },
  //     "beach.jpg",
  //   ],
  photos: [],
  secondsPerPhoto: 5,

  // ---------- VIDEOS  (put .mp4 files in:  media/videos/ ) ----------
  // Same rules as photos.
  videos: [],

  // ---------- MUSIC  (put your .mp3 in:  media/music/ ) ----------
  musicFile: "placeholder-music.mp3",   // change to your file name, e.g. "our-song.mp3"
  musicVolume: 0.10,                    // 0.10 = 10%

  // ---------- LOVE LETTER ----------
  // Write between the two ` marks. New lines and blank lines are kept.
  // Arabic works too. Just don't type the ` character inside the letter.
  letter: `[Write your personal letter here]`,
  letterSignature: "",                  // e.g. "Forever yours, ..."  (optional)

  // ---------- DECORATIONS ----------
  snowfall: true,
  animations: true,                     // false = no twinkling, snow or motion
};
