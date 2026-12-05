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

## 2. Width: resolve it in CSS, not inline

**Symptom:** the bar did not match the player width, observed as an inline
`829px` on a `640px` player, and later `1024px` on an `853px` player.

**Cause:** YouTube writes a pixel width inline from JS and does not re-run it
when the layout changes. The value goes stale.

**Fix:**

```css
left: 0 !important;
right: 0 !important;
width: auto !important;
```

With both offsets set, the width resolves in CSS on every layout, so it tracks
the player instead of waiting for YouTube's JS.

`left: 0` is deliberate: upstream inherits YouTube's 12px inset, which is
invisible while the bar floats over video but reads as a gap at each end once
the bar sits on its own strip.

## 3. `.ytp-chapter-hover-container` width

**Symptom:** chapter hover region did not match the bar.

**Cause:** it carries its own copy of the same stale inline pixel width.

**Fix:**

```css
width: 100% !important;
margin-left: 0 !important;
margin-right: 0 !important;
```

`.ytp-progress-bar-container` and `.ytp-progress-bar` need no rule: they have
no inline width and fill their parent, so they self-correct once the bar is
right.

## 4. Square off the seek bar

**Symptom:** rounded cap on the end of the progress bar looked like a notch
once the bar was flush with the player edges.

**Fix:** `border-radius: 0 !important` on `.ytp-progress-bar`,
`.ytp-progress-list`, `.ytp-play-progress`, `.ytp-load-progress`,
`.ytp-hover-progress` and `.ytp-progress-bar-container`; any of them may carry
the rounding.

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

## 6. Measure the bar height (JS), for page spacing only

Upstream's `#below` margin, tooltip offset and settings-menu offset all derive
from `--yt8447-height`. With the bar's real height varying (52px vs 59px), those
drift. `main()` now measures `offsetHeight` once per layout and sets
`--yt8447-height` / `--yt8446-gap`.

This is **page spacing only**: the bar's own position comes from `top: 100%`
(change 1) and does not depend on this number, so a stale value here is
cosmetic rather than a bug.

Also added `window.addEventListener('resize', main)` so the measurement
refreshes, and renamed the unused `evt` parameter to `_evt`.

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
