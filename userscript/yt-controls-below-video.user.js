// ==UserScript==
// @name         YouTube Player Controls Below the Video
// @name:ja      YouTube Player Controls Below the Video
// @description  Always display the YouTube player controls, move them below the video, and remove the top and bottom gradient overlays. Fork of CY Fung's script. 
// @description:ja YouTubeプレイヤーの操作ボタンを常に表示し動画の下に移動して、上部・下部のグラデーションオーバーレイを削除します。CY Fung氏のスクリプトのフォーク版です。
// @namespace    Userscript
// @version      0.1.21.2
// @match        https://www.youtube.com/*
// @grant        none
// @noframes
// @author       anon00 (Original by CY Fung)
// @license      MIT
// @run-at       document-start
// @downloadURL and @updateURL are deliberately omitted: pulling an update from
// Greasyfork would overwrite the local patches. See userscript/CHANGES.md.
// ==/UserScript==

(() => {

  /** @type {globalThis.PromiseConstructor} */
  const Promise = (async () => { })().constructor; // YouTube hacks Promise in WaterFox Classic and "Promise.resolve(0)" nevers resolve.

  const SCRIPT_CLASSNAME = 'yt8447-enabled'
  const SCRIPT_CSS_ID = 'fj74F'

  const css_text = `

  /* コントローラーとシークバーを常に表示させる */
.html5-video-player.ytp-autohide .ytp-chrome-bottom {
    opacity: 1 !important;
    top: 100% !important;
    bottom: auto !important;
}

/* マウスカーソル自体も動画の上で消えないようにする */
.html5-video-player.ytp-autohide {
    cursor: default !important;
}


  /* === グラデーション非表示処理（追加分） === */
  .ytp-gradient-bottom,
  .ytp-gradient-top {
      display: none !important;
      opacity: 0 !important;
      visibility: hidden !important;
  }

  html{
      --yt8447-chrome-background: black;
  }
  html[dark] {
      --yt8447-chrome-background: transparent;
  }

  .${SCRIPT_CLASSNAME} {
      --yt8446-gap: 64px;
      --yt8447-height: 52px;
      --yt8446-offset-y-min: 4px;

      --yt8448-gap: max(var(--yt8446-gap), var(--subs-gap, 0px));
      --yt8448-gap-theater: max(var(--yt8446-gap), var(--subs-gap-theater, 0px));

      --yt8446-offset-y: 0px;
      --yt8446-offset-y: calc( ( var(--yt8448-gap) - var(--yt8446-gap) ) / 2 );
      --yy8446-offset-y1: max(var(--yt8446-offset-y-min), var(--yt8446-offset-y, 0px));
  }

  .${SCRIPT_CLASSNAME} #columns.ytd-watch-flexy {
      --subs-gap: var(--yt8448-gap);
      --subs-gap-theater: var(--yt8448-gap-theater);
  }

  .${SCRIPT_CLASSNAME}:not([fullscreen]) ytd-player#ytd-player .ytp-chrome-bottom {
      /* Pin the bar's top edge to the player's bottom edge. This replaces
         bottom: -Npx, where N was a measured bar height + fudge: that number
         went stale whenever the layout changed and the bar crept back up onto
         the video. top: 100% needs no measurement and cannot drift.
         Deliberately no offset: the progress bar grows taller on hover and
         that growth is upward, so any added gap gets eaten and the bar ends
         up overlapping the video while hovering. Flush survives hovering. */
      top: 100% !important;
      bottom: auto !important;
      /* The width is deliberately left alone: no left, right or width here.

         YouTube places the red bar with scaleX(<fraction>) of the bar box, but
         the ball with translateX(<px>) where the px is
         <fraction> * internalWidth, and internalWidth is the player width
         minus the 12px insets, i.e. the width of YouTube's own bar box. It is
         a number in JS, not something CSS can change. Any box that is not
         exactly that wide desyncs the two:

           wider box  -> red bar runs past the ball, and clicks seek ahead
                         of the cursor, both by (fraction * 24px)
           scaleX()   -> fixes the ball but skews click-to-seek the same way

         So the bar keeps YouTube's own width. Cost: the bar stops 12px short
         of each player edge (YouTube's stock inset). That is the price of the
         ball sitting exactly on the end of the red bar, and exact seeking. */
  }

  /* Nothing here for .ytp-chapter-hover-container, on purpose.

     An earlier revision forced width: 100% !important and margin: 0
     !important on it, on the assumption that its inline px width was a stale
     copy of the bar width. It is not: on a video with chapters there is one
     .ytp-chapter-hover-container per chapter, float: left, with its own
     inline width (that chapter's px) and margin-right: 4px. YouTube derives
     them from the bar width itself.

     Forcing 100% turns every chapter into a full-width float, so each one
     takes its own line. On an 11-chapter video the bar grows 11 rows tall and
     the play progress is painted once per row: the stacked/duplicated bar
     reported as "the bar is doubling into many bars". The inline px widths
     only go stale if the bar width does, and the resize nudge below fixes
     that at the source.

     Verified against stock YouTube on a chaptered video: with this rule gone
     the chapter rows, widths and the red bar match stock exactly. */

  /* No border-radius override: the bar keeps YouTube's own pill ends. That
     only looked wrong while the bar was stretched flush to the player edges,
     where a rounded cap read as a notch. The bar is inset again (see the
     .ytp-chrome-bottom block), so the stock radius is correct. */

  /* YouTube styles the played portion with
       linear-gradient(90deg, rgb(255,0,51) 80%, rgb(255,39,145))
     on live/DVR content: solid red to 80%, then a ramp to pink. Drop the
     image and pin one flat colour so the bar reads as a single solid run. */
  .${SCRIPT_CLASSNAME}:not([fullscreen]) ytd-player#ytd-player .ytp-play-progress {
      background-image: none !important;
      background-color: rgb(255, 0, 51) !important;
  }

  .${SCRIPT_CLASSNAME}:not([fullscreen]) ytd-player#ytd-player .ytp-tooltip.ytp-bottom {
      margin-top: calc( var(--yt8447-height) + var(--yy8446-offset-y1) );
  }

  .${SCRIPT_CLASSNAME}:not([fullscreen]) ytd-player#ytd-player .ytp-chrome-bottom::before {
      position: absolute;
      /* The bar box is inset 12px from the player on each side; reach past it
         so the background strip still spans the full player width. */
      left: -12px;
      right: -12px;
      content: '';
      display: block;
      bottom: 0px;
      top: 0;
      background-color: var(--yt8447-chrome-background, transparent);
      z-index: -1;
      transform: translateZ(-1px);
  }

  .${SCRIPT_CLASSNAME}:not([fullscreen]) ytd-player#ytd-player #movie_player::after {
      position: absolute;
      display: block;
      content: '';
      left: 0;
      right: 0;
      height: var(--yt8447-height);
      bottom: calc( var(--yt8447-height) * -1 );
      opacity: 0 !important;
      pointer-events: auto !important;
  }

  .${SCRIPT_CLASSNAME}:not([fullscreen]) ytd-player#ytd-player #movie_player .ytp-popup.ytp-settings-menu {
      transform: translateY( var(--yt8447-height) );
  }

  .${SCRIPT_CLASSNAME}:not([fullscreen]) ytd-player#ytd-player #movie_player {
      overflow: visible;
      z-index: 999;
  }

  .${SCRIPT_CLASSNAME}[theater]:not([fullscreen]) #below.ytd-watch-flexy, .${SCRIPT_CLASSNAME}[theater]:not([fullscreen]) #secondary.ytd-watch-flexy {
      --yt8448-gap: var(--yt8448-gap-theater);
  }

  .${SCRIPT_CLASSNAME}:not([fullscreen]) #below.ytd-watch-flexy, .${SCRIPT_CLASSNAME}[theater]:not([fullscreen]) #secondary.ytd-watch-flexy {
      margin-top: var(--yt8448-gap) !important;
      transition: margin-top 0.25s;
  }

  @supports (color: var(--general-fix-video-ended-mode-display)) {
    /* this is a general fix, might or might not directly related to this script */
    #movie_player .html5-video-container {
        position: absolute;
        bottom: 0;
        top: 0;
        left: 0;
        right: 0;
        overflow: hidden; /* to against overflow:visible in #movie_player in some userscripts */
        contain: layout size paint style; /* if supported */
    }
    #movie_player .html5-video-container > video[style*="top: -"],
    #movie_player .html5-video-container > video[style*="top:-"] {
        margin-top: -1px !important; /* (.ended-mode#movie_player) video size 943 x 530.44, but top: -530px only */
    }
  }

  .${SCRIPT_CLASSNAME}:not([fullscreen]) .html5-video-player[class]:not(.ytp-fullscreen) .ytp-chrome-bottom[class]:hover {
    opacity: initial;
    visibility: initial;
  }

  html body ytd-watch-flexy.${SCRIPT_CLASSNAME}:not([fullscreen])[rounded-player-large][default-layout] #ytd-player.ytd-watch-flexy {
    overflow: initial;
  }

  html body ytd-watch-flexy.${SCRIPT_CLASSNAME}:not([fullscreen])[class] #ytd-player.ytd-watch-flexy[class] {
    overflow: initial;
  }

  `;

  let mState = 0;
  let nudgePending = false;
  let observedPlayer = null;

  // Layout changes that are not window resizes (theater mode, the columns
  // settling after a navigation, a new video with another aspect ratio) leave
  // YouTube's inline bar width stale, which shows up as a bar wider or
  // narrower than the player. The player element is the one thing that changes
  // size in all of those cases, so watch it. Deliberately not the bar itself:
  // it grows taller on hover, which would re-measure and shift the page under
  // the cursor.
  const barObserver = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => {
      const ytdFlexy = document.querySelector('ytd-watch-flexy');
      if (ytdFlexy !== null) measureBar(ytdFlexy);
    })
    : null;

  // Measure the bar and feed the numbers the CSS needs.
  // offsetWidth/offsetHeight are the untransformed layout box, so the scale
  // applied in CSS does not feed back into these measurements.
  function measureBar(ytdFlexy) {
    const player = ytdFlexy.querySelector('#movie_player');
    const chromeBottom = player && player.querySelector('.ytp-chrome-bottom');
    if (!player || !chromeBottom) return;

    if (barObserver && observedPlayer !== player) {
      barObserver.disconnect();
      barObserver.observe(player);
      observedPlayer = player;
    }

    // The bar's real height is not a constant: it is 52px on some players and
    // 59px on others, and it changes with layout/mode. The hardcoded
    // --yt8447-height therefore under-shoots and the bar ends up clipping the
    // bottom few px of the video. Measure it instead, and derive the gap below
    // the player from it so the page content still clears.
    const barHeight = chromeBottom.offsetHeight;
    if (barHeight > 0 && ytdFlexy.dataset.yt8447BarHeight !== String(barHeight)) {
      ytdFlexy.dataset.yt8447BarHeight = String(barHeight);
      ytdFlexy.style.setProperty('--yt8447-height', barHeight + 'px');
      ytdFlexy.style.setProperty('--yt8446-gap', (barHeight + 20) + 'px');
    }

    // YouTube writes the bar width inline from JS and does not re-run it when
    // the layout changes without a window resize, so it can be stale (e.g.
    // 829px on a 640px player) and the bar no longer matches the player. A
    // synthetic resize makes the player re-measure itself and rewrite it
    // (616px -> 476px when the player becomes 500px).
    //
    // This only fixes the bar's width; the ball and the red bar are positioned
    // from the same number, so they stay aligned with each other either way.
    const playerWidth = player.clientWidth;
    const barWidth = chromeBottom.offsetWidth;
    if (playerWidth <= 0 || barWidth <= 0) return;

    if (Math.abs(barWidth - (playerWidth - 24)) > 2) {
      if (!nudgePending) {
        nudgePending = true;
        window.dispatchEvent(new Event('resize'));
      }
    } else {
      nudgePending = false;
    }
  }

  async function main(_evt) {
    try {
      await Promise.resolve();
      if (mState === 0) {
        if (document.getElementById(SCRIPT_CSS_ID)) {
          mState = -1;
          console.warn('yt8447: duplicated script');
          return;
        }
        const style = document.createElement('style');
        style.textContent = css_text;
        style.id = SCRIPT_CSS_ID;
        document.head.appendChild(style);
        mState = 1;
      }
      if (mState < 1) return;

      const ytdFlexy = document.querySelector('ytd-watch-flexy');
      if (ytdFlexy !== null) {

        let isValid = true;
        if (ytdFlexy.hasAttribute('hidden')) isValid = false;
        else if (ytdFlexy.matches('[hidden] ytd-watch-flexy')) isValid = false;

        ytdFlexy.classList.toggle(SCRIPT_CLASSNAME, isValid);

        measureBar(ytdFlexy);
      }
    } catch (e) { console.log(e) }

  }

  document.addEventListener('yt-navigate-finish', main, false);
  document.addEventListener('yt-page-data-fetched', main, false);
  window.addEventListener('resize', main, { passive: true });

  /* === 矢印キーでシークできないときの保険 ===

     YouTube's own arrow-key seeking lives in the player's keyboard service,
     which is attached to the #movie_player element. It can stay silent: seen
     once on Safari, where the keydown did reach the player (target
     #movie_player) and YouTube neither seeked nor called preventDefault, so no
     layer of the page moved the video. That state is not reproducible and the
     check that gates the seek is a player-state test (ad presenting, video not
     loaded, live without DVR), so no CSS here can cause or fix it.

     Rather than guess at a cause we cannot reproduce, add a net. 120ms after
     the key, if the video has not moved at all, seek ourselves. When YouTube
     works, currentTime has already changed and this does nothing, so it can
     never seek twice. Keys and steps match YouTube's own: arrows 5s, j/l 10s,
     scaled by playback rate. */
  const KEY_STEP = {
    ArrowLeft: -5, ArrowRight: 5, KeyJ: -10, KeyL: 10, j: -10, l: 10,
  };

  // Never seek on keys meant for a text field or an open menu: there the arrow
  // keys move a selection, the video stays still, and the net would fire.
  const KEY_FALLBACK_SKIP = 'input, textarea, select, [contenteditable=""], ' +
    '[contenteditable="true"], .ytp-popup, [role="menu"], [role="listbox"], [role="dialog"]';

  function keyboardSeekFallback(evt) {
    const step = KEY_STEP[evt.code] !== undefined ? KEY_STEP[evt.code] : KEY_STEP[evt.key];
    if (step === undefined) return;
    if (evt.altKey || evt.ctrlKey || evt.metaKey) return;
    if (evt.target instanceof Element && evt.target.closest(KEY_FALLBACK_SKIP)) return;

    const player = document.getElementById('movie_player');
    const video = player && player.querySelector('video');
    if (!player || !video) return;

    const before = video.currentTime;
    setTimeout(() => {
      if (evt.defaultPrevented) return; // somebody handled it
      if (video.currentTime !== before) return; // YouTube seeked
      if (!video.isConnected || video.seeking) return;
      if (!Number.isFinite(video.duration) || video.readyState === 0) return; // live / not loaded
      const target = before + step * (video.playbackRate || 1);
      player.seekTo(Math.min(Math.max(target, 0), video.duration), true);
    }, 120);
  }

  document.addEventListener('keydown', keyboardSeekFallback, false);
})();