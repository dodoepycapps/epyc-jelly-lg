# UX scenario (sent to LG as store/ux-scenario.pdf)

App: EPYC Jelly 1.0.0 (app.epyc.jelly). Web app, 1920x1080, webOS TV 6.0 and later.

EPYC Jelly is a client for a Jellyfin media server that the user runs. It has no content of its own, no purchase, no advertising, no account with the developer.

## Test access

Server address, user name and sign-in for LG: entered in Seller Lounge only, never written in this file.

## Screens

1. Sign-in. Type the address of the server, OK on "Continue". A Quick Connect code appears, approved from another device; or type a user name and its sign-in word.
2. Home. Tab bar (Home, one tab per library, search, profile) and shelves: Continue watching, Next up, Recently added. The highlighted title is presented at the top.
3. Library. Poster wall, sort, filter and genre panels, letters on the right.
4. Search. Opens the keyboard of the TV; results appear while typing.
5. Title page. Play or Resume, From the beginning, Trailer (opens the YouTube app of the TV, shown only when the server lists a YouTube trailer that still exists), Watched, Favourite, File details; seasons and episodes; cast; similar titles.
6. Player. Seek bar, pause, -10 s, +30 s, audio, subtitles, quality, speed, chapters, information; skip intro; next episode.
7. Photos. One by one, or slideshow.
8. Profile. Preferences, about, sign out.

## Keys

| Key | Action |
| --- | --- |
| Arrows | Move the focus |
| OK | Choose; held on a title: its options |
| Back | Close the panel, then the previous screen; on Home or Sign-in: the home screen of the TV |
| Play, Pause, Stop, Rewind, Fast forward | Player |
| Magic Remote pointer | Every element that the arrows reach |

Player with the controls hidden: Left -10 s, Right +30 s, Up or Down shows them, OK pauses.

## Interruptions

When the app goes to the background the video is paused. Progress is reported to the server every 10 seconds, on pause and on stop.
