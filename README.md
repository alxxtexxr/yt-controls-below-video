# YouTube Player Controls Below the Video

A userscript (run with Userscripts, Tampermonkey or Violentmonkey) that moves
YouTube's player control bar out of the video frame and parks it in a strip
underneath, so it stops covering the video. Runs on watch pages only
(`youtube.com/watch`).

## Preview

**Before:** the control bar covers the bottom of the video.

![YouTube player with the control bar overlaid on the video](images/before.jpg)

**After:** the control bar moved into its own strip below the video, so the
whole frame stays visible.

![YouTube player with the control bar below the video](images/after.jpg)

## Installing

You need a userscript manager for your browser; pick one of the options below.
Download `yt-controls-below-video.user.js` first, keeping the `.user.js`
extension since the manager recognises scripts by it.

<details open>
<summary><b>Safari with Userscripts</b></summary>

1. Install [Userscripts](https://apps.apple.com/us/app/userscripts/id1463298887)
   from the App Store.
2. In Safari, open Settings > Extensions and turn Userscripts on.
3. Set its website access to **Allow on Every Website**. Without this the script
   loads but never runs, and no error appears.
4. Click the Userscripts button in the toolbar, choose **Open Scripts Folder**,
   then drag the downloaded `yt-controls-below-video.user.js` into that folder.
5. Reload the YouTube tab.

After editing the script, quit Userscripts and reopen it. A page reload
alone is not enough, because the script is held in memory.

</details>

<details>
<summary><b>Chrome, Firefox, Edge with Tampermonkey or Violentmonkey</b></summary>

1. Install [Tampermonkey](https://www.tampermonkey.net/) or
   [Violentmonkey](https://violentmonkey.github.io/).
2. On Chrome 138 and later with Tampermonkey 5.3 or later, the manager cannot
   run scripts until you enable **Allow User Scripts** in its settings, or turn
   on Developer Mode at `chrome://extensions`. Firefox needs nothing extra.
3. Drag the downloaded file into the browser window, and the manager will offer
   to install it. If nothing happens, open the manager's dashboard, create a new
   script, and paste in the file's contents.
4. Reload the YouTube tab.

</details>

<br>

Only Safari with Userscripts has been tested so far. The others should work,
because the script is plain CSS and JavaScript with no browser-specific API,
but that is unverified.

## Restoring the script

If the script gets replaced or your changes are lost, the bar goes back over
the video. If you keep this project folder on your computer, one command
restores it to the Userscripts folder:

```bash
./install.sh
```

To run it, open a terminal:

- **macOS:** Terminal (in Applications > Utilities), drag `install.sh` into the
  window, then press Return.
- **Linux:** open a terminal in the project folder and run `./install.sh deploy
  <folder>`, since the default target is the macOS Userscripts folder.
- **Windows:** use Git Bash or WSL and the same command. PowerShell and Command
  Prompt cannot run it.

For any other manager, pass its scripts folder with
`./install.sh deploy <folder>`, or copy
`userscript/yt-controls-below-video.user.js` into place yourself.

Then reload the YouTube tab. In Safari, quit Userscripts and reopen it
first, because Userscripts holds scripts in memory and a page refresh alone will
not pick up the change. Tampermonkey and Violentmonkey read the script fresh on
reload, so no restart is needed there.

<details>
<summary><b>All install.sh commands</b></summary>

```bash
./install.sh          # deploy canonical -> live folder
./install.sh capture  # snapshot live folder -> canonical (+ regenerate patch)
./install.sh check    # show whether canonical and live differ
./install.sh patch    # rebuild changes.patch from canonical
./install.sh deploy ~/some/folder   # deploy somewhere else
```

Typical loop: tweak the deployed copy in your manager while experimenting, then
`./install.sh capture` once it looks right, and commit. `capture` and `check`
accept a folder argument too, for managers that keep scripts elsewhere.

</details>
