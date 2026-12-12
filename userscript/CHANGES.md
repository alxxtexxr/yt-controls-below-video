# What we changed, and why

Base: `upstream-0.1.21.2.user.js.txt`, a pristine copy of
[CY Fung's script, fork "Pinned & Gradient Removed"](https://greasyfork.org/en/scripts/595894),
downloaded 2026-12-05.

```text
sha256  fad561c3a6ad47b3069f54b578bd5001ab2f618e00ea5243cac8f9a8f9c94b6e
```

`changes.patch` is the complete diff, verified to reproduce
`yt-controls-below-video.user.js` byte-for-byte when applied to that base.

---

## 1. Vertical position: `top: 100%` instead of `bottom: -Npx`

**Symptom:** the control bar still overlapped the bottom of the video by a few
pixels, clipping the streamer.

**Cause:** upstream positions the bar with

```css
bottom: calc( var(--yt8447-height) * -1 - var(--yy8446-offset-y1) );
```

where `--yt8447-height` is hardcoded to `52px`. The real bar is **59px** on
this machine, so the bar was pushed down 56px for a 59px element and sat 3px
*inside* the video.

**Fix:** pin the top edge to the player's bottom edge instead:

```css
top: 100% !important;
bottom: auto !important;
```

`100%` resolves against the player height, so there is no measurement and
nothing that can go stale.

Deliberately no offset. Adding one (e.g. `calc(100% + 2px)`) does look better
at rest, but the progress bar grows taller on hover and that growth is upward,
so the extra gap gets consumed and the bar overlaps the video while hovering.
Flush at `100%` is the position that survives both states.

The `.ytp-autohide` rule had to change identically: it re-applied the old
`bottom` value with `!important` and would otherwise have undone this while
idle.

> We first tried *measuring* the height in JS and feeding it to
> `--yt8447-height`. That worked until the next layout change invalidated the
> cached value and the overlap returned. `top: 100%` is the durable version.

## 2. Width: leave YouTube's width alone

**Symptom (a):** the bar did not match the player width, observed as an inline
`829px` on a `640px` player, and later `1024px` on an `853px` player.

**Symptom (b):** the red ball stopped sitting at the end of the red bar. It sat
left of it, by more the further into the video.

**Cause of (a):** YouTube writes a pixel width inline from JS and does not
re-run it when the layout changes without a window resize. The value goes
stale. That is fixed in JS now (see 6.3), by asking the player to re-measure.

**Cause of (b):** YouTube does not position the red bar and the ball the same
way.

* `.ytp-play-progress` (the red bar) is full width with
  `transform: scaleX(<fraction>)`, i.e. `<fraction> * barBoxWidth`.
* `.ytp-scrubber-container` (the ball) is `left: -6px` with
  `transform: translateX(<px>)`, and that px is `<fraction> * internalWidth`,
  computed in JS.

`internalWidth` is the player width minus the two 12px insets: the width of
YouTube's own bar box. It is a number in JS, not something CSS can change.

Every attempt to make the bar reach the player's edges therefore desyncs the
two, by `fraction * 24px`:

| what we did to the box | bar | ball | click-to-seek |
|---|---|---|---|
| `left:0; right:0; width:auto` (wider box) | flush | lags behind | jumps ahead |
| `scaleX(playerWidth / barWidth)` | flush | correct | jumps ahead |
| nothing (YouTube's own width) | 12px inset | correct | correct |

Measured with the wider box: 11.5px behind at 48% of a 640px player, and 17.5px
behind at 73% of a 1061px player. The 73% screenshot is what started this
change.

**Fix:** do not touch the width at all. No `left`, no `right`, no `width`, no
`transform` on `.ytp-chrome-bottom`. The bar keeps YouTube's own box, so the
ball, the red bar, the hover preview and the seek maths all agree by
construction, at every position in the video.

**Cost:** the bar stops 12px short of each player edge. That is YouTube's stock
inset; it is visible now that the bar sits on its own strip instead of over the
video. It is the price of the ball sitting exactly on the end of the red bar.
Tried and rejected as alternatives: widening the box (ball lags), scaling the
box (ball is fine, but clicking the bar seeks ~4% ahead of the cursor, because
seeking divides `clientX` by `internalWidth`).

`::before` (the background strip) still reaches past the box with
`left: -12px; right: -12px` so the strip keeps spanning the whole player.

## 3. Chapters: no rule on `.ytp-chapter-hover-container` (a rule was removed)

**Symptom:** on a video **with chapters** the bar was drawn many times over,
one full-width red bar per chapter, stacked downward like a barcode, with the
control buttons pushed down and the page content shoved along with them.

**Cause:** an earlier revision of this script forced

```css
width: 100% !important;
margin-left: 0 !important;
margin-right: 0 !important;
```

on `.ytp-chapter-hover-container`, on the theory that its inline pixel width
was a stale copy of the bar width (symptom (a) in 2). That theory was wrong.
On a chaptered video there is **one** `.ytp-chapter-hover-container` per
chapter, laid out as `float: left`, and each carries its own inline
`width: <that chapter's px>; margin-right: 4px`. YouTube computes them from
the bar width, so they are correct whenever the bar width is correct.

Forcing `width: 100%` makes every chapter a full-width float, so each one
takes its own line. The chapter container is 6px tall, so the rows land at a
6px pitch: an 11-chapter video draws 11 rows, and the played portion is
painted once per row. That is the "bar doubling into many bars" report.

**Fix:** delete the rule. There is deliberately no replacement, only a comment
in the script so it does not come back.

**Verified** on a real chaptered video (`cMx139eTxoc`, 11 chapters) against
stock YouTube in the same viewport:

| | chapter rows | chapter widths | `.ytp-progress-list` |
|---|---|---|---|
| stock | 1 | 144, 51, 58, 75, 98, 70, 99, 38, 81, 59, 43 | 144x4 |
| with the rule | 11, at 6px pitch | 856 each (all 100%) | 856x4 |
| rule removed | 1 | identical to stock | 144x4 |

`.ytp-progress-bar-container` and `.ytp-progress-bar` need no rule either: they
have no inline width and fill their parent, so they self-correct once the bar
is right.

## 4. Border radius: keep YouTube's

Upstream had no rule here. An earlier revision squared the bar off
(`border-radius: 0 !important` on `.ytp-progress-bar`, `.ytp-progress-list`,
`.ytp-play-progress`, `.ytp-load-progress`, `.ytp-hover-progress` and
`.ytp-progress-bar-container`) because a rounded cap read as a notch while the
bar was stretched flush to the player edges.

That is gone. The bar is inset again (2), so the stock radius is correct and
there is no reason to override it. Nothing in this script touches
`border-radius` now.

## 5. Flat play progress

**Symptom:** a pink section that ended abruptly partway along the red bar.

**Cause:** YouTube styles the played portion with

```text
linear-gradient(90deg, rgb(255,0,51) 80%, rgb(255,39,145))
```

on live/DVR content: solid red to 80%, then a ramp to pink. The seam is where
that gradient element meets the flat-coloured live-edge region.

**Fix:**

```css
background-image: none !important;
background-color: rgb(255, 0, 51) !important;
```

Only affects live streams; normal videos were already flat red.

## 6. Measurements (JS)

### 6.1. Bar height, for page spacing only

Upstream's `#below` margin, tooltip offset and settings-menu offset all derive
from `--yt8447-height`. With the bar's real height varying (52px vs 59px), those
drift. `main()` now measures `offsetHeight` once per layout and sets
`--yt8447-height` / `--yt8446-gap`.

This is **page spacing only**: the bar's own position comes from `top: 100%`
(change 1) and does not depend on this number, so a stale value here is
cosmetic rather than a bug.

### 6.2. Nothing for the scrubber

The scrubber needs no measurement, because the bar keeps YouTube's width (2).

### 6.3. Keeping those numbers fresh

* `window.addEventListener('resize', main)`.
* A `ResizeObserver` on `#movie_player`. Window resizes are not the only thing
  that changes the player size: theater mode, a new video with another aspect
  ratio, and the columns settling after a navigation all do, without a resize
  event. Watching the bar itself is wrong — it grows taller on hover, and
  re-measuring then shifts the page under the cursor.
* A synthetic `window.dispatchEvent(new Event('resize'))` when YouTube's inline
  bar width does not match `playerWidth - 24` (more than 2px off), which is how
  symptom (a) in 2 comes back. The player re-measures itself and rewrites the
  width (verified: 616px -> 476px when the player becomes 500px). A flag keeps
  it to one nudge until the numbers agree, so it cannot loop with our own
  resize listener.

Also renamed the unused `evt` parameter to `_evt`.

## 7. Arrow-key seeking: a safety net (JS)

**Symptom:** on Safari, with the bar below the video, `←` and `→` did not seek
at all. Reported as "without this script it works".

**What the measurement showed** (instrumented page, real key presses):

```text
K ArrowLeft/37 tgt=#movie_player act=#movie_player dp=0 dt=0.45
```

The key reached the player element, the video kept playing, and **nothing**
called `preventDefault`: YouTube's own handler never acted, and no other layer
of the page seeked either.

**What gates the seek.** YouTube has two keyboard layers. The player's own
service (`new Pmb(...)`) is attached to `#movie_player` only, so it sees a key
press only when the press lands inside the player element. Its seek path is
gated by one predicate, `api.Di()`, which in `base.js` is

```text
not (config.Na or config.disableSeek)
not ad-presenting, not unloaded, not live-without-DVR, not (app.Wm() and type!=3)
```

Every term is **player state**. There is no layout, size or position term, so
no CSS in this script can flip it.

**Could not reproduce.** Four instrumented runs on the failing machine, all of
which seeked correctly: script CSS on and off, focus on the player and on
`body`, key sent to the player root, to a button inside it, and to `body`
(`d=5.0`, `preventDefault` set). One run reproduced the failure and could not be
made to do so again. So the cause is a transient player state, not the bar's
position.

**Fix: a net, not a cause.** 120ms after an arrow / `j` / `l` key, if
`currentTime` has not moved, the script seeks itself with the public
`seekTo`. YouTube's own seek changes `currentTime` immediately, so the net
cannot fire twice when YouTube works. It also stands down when

* the event was `preventDefault`ed,
* the video is live (`duration` not finite) or not loaded (`readyState === 0`),
* a seek is already in progress,
* the key was aimed at a text field, `.ytp-popup`, or a `menu`/`listbox`/`dialog`
  — there the arrows move a selection and the video legitimately stays still,
* alt/ctrl/meta is held.

**Verified** in headless WebKit and Chromium on a real watch page, video paused
so that only a seek can move the clock:

| case | result |
|---|---|
| real `→` / `←` (YouTube handles it) | `+5.00` / `-5.00`, no double seek |
| silent handler (`keyCode` 0, `evt.code` intact) `→` / `←` / `l` | `+5.00` / `-5.00` / `+10.00` |

**Rejected:** handling the keys unconditionally (double seek whenever YouTube
also works); continuing to look for a CSS cause (the gate has no layout term);
doing nothing (the failure is real, even if rare).

---

## Re-applying after an upstream update

Upstream updates overwrite all of this. To rebuild our version from a new
upstream release:

```bash
cd userscript

# 1. save the new upstream
curl -sSL -o upstream-NEW.user.js.txt \
  "https://update.greasyfork.org/scripts/595894/Youtube%20Player%20Controls%20below%20Video%20(Pinned%20%26%20Gradient%20Removed).user.js"

# 2. try the existing patch (it may still apply, or need rebasing)
patch -o rebuilt.user.js upstream-NEW.user.js.txt < changes.patch

# 3. if that failed, apply by hand using the list above,
#    then regenerate the patch:
diff -u --label upstream-NEW.user.js.txt \
        --label yt-controls-below-video.user.js \
        upstream-NEW.user.js.txt rebuilt.user.js > changes.patch

# 4. deploy
../install.sh
```

If step 2 reports rejects, the conflict is almost certainly in the
`.ytp-chrome-bottom` block; that is where most of our changes live.
