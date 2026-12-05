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
      /* YouTube writes a stale px width inline (e.g. 829px on a 640px
         player). Resolve it in CSS instead, so it tracks the player on
         every layout rather than waiting for YouTube's JS to re-run.
         Flush to the player edges: the stock 12px inset is invisible while
         the bar overlays the video, but reads as a gap once the bar sits on
         its own strip below the video. */
      left: 0 !important;
      right: 0 !important;
      width: auto !important;
  }

  /* Carries its own stale inline px width; 100% of the (now correct)
     progress-bar container. */
  .${SCRIPT_CLASSNAME}:not([fullscreen]) ytd-player#ytd-player .ytp-chapter-hover-container {
      width: 100% !important;
      margin-left: 0 !important;
      margin-right: 0 !important;
  }

  /* Square off the seek bar. YouTube rounds it into a pill; flush against the
     player edges a rounded cap reads as a notch, so drop the radius at every
     level that carries one. */
  .${SCRIPT_CLASSNAME}:not([fullscreen]) ytd-player#ytd-player .ytp-progress-bar,
  .${SCRIPT_CLASSNAME}:not([fullscreen]) ytd-player#ytd-player .ytp-progress-list,
  .${SCRIPT_CLASSNAME}:not([fullscreen]) ytd-player#ytd-player .ytp-play-progress,
  .${SCRIPT_CLASSNAME}:not([fullscreen]) ytd-player#ytd-player .ytp-load-progress,
  .${SCRIPT_CLASSNAME}:not([fullscreen]) ytd-player#ytd-player .ytp-hover-progress,
  .${SCRIPT_CLASSNAME}:not([fullscreen]) ytd-player#ytd-player .ytp-progress-bar-container {
      border-radius: 0 !important;
  }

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
      left: 0;
      right: 0;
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

        // The bar's real height is not a constant: it is 52px on some players
        // and 59px on others, and it changes with layout/mode. The hardcoded
        // --yt8447-height therefore under-shoots and the bar ends up clipping
        // the bottom few px of the video. Measure it instead, and derive the
        // gap below the player from it so the page content still clears.
        const chromeBottom = ytdFlexy.querySelector('#movie_player .ytp-chrome-bottom');
        const barHeight = chromeBottom ? chromeBottom.offsetHeight : 0;
        if (barHeight > 0 && ytdFlexy.dataset.yt8447BarHeight !== String(barHeight)) {
          ytdFlexy.dataset.yt8447BarHeight = String(barHeight);
          ytdFlexy.style.setProperty('--yt8447-height', barHeight + 'px');
          ytdFlexy.style.setProperty('--yt8446-gap', (barHeight + 20) + 'px');
        }
      }
    } catch (e) { console.log(e) }

  }

  document.addEventListener('yt-navigate-finish', main, false);
  document.addEventListener('yt-page-data-fetched', main, false);
  window.addEventListener('resize', main, { passive: true });
})();