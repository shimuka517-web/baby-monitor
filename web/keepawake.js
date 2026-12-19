/* タブレットなどで、画面を開いている間は「使われている」とOSに伝えて、暗くならないようにする。
   - https（Tailscaleのアドレス）なら Screen Wake Lock を使う
   - http（家のWi-FiのIPアドレス）では Wake Lock が使えないので、見えない小さな動画を流し続ける
   ベッドのタッチ画面（localhost）は、ラズパイ側で画面を管理しているので何もしない */
(function () {
  if (['localhost', '127.0.0.1'].includes(location.hostname)) return;
  let lock = null, video = null;

  async function wakeLock() {
    try {
      if ('wakeLock' in navigator && window.isSecureContext && document.visibilityState === 'visible' && !lock) {
        lock = await navigator.wakeLock.request('screen');
        lock.addEventListener('release', () => { lock = null; });
      }
    } catch (e) { lock = null; }
  }

  function playVideo() {
    if (!video) {
      video = document.createElement('video');
      video.muted = true; video.loop = true; video.playsInline = true;
      ['muted', 'playsinline', 'webkit-playsinline', 'loop'].forEach((a) => video.setAttribute(a, ''));
      video.setAttribute('aria-hidden', 'true'); video.tabIndex = -1;
      // ある程度の大きさで「見えている」動画でないとOSが画面をつけておいてくれないので、ほぼ透明にして背面に置く
      video.style.cssText = 'position:fixed;left:0;top:0;width:60vw;height:60vh;opacity:0.01;pointer-events:none;z-index:-1;';
      [['/keepawake.webm', 'video/webm'], ['/keepawake.mp4', 'video/mp4']].forEach(([src, type]) => {
        const s = document.createElement('source'); s.src = src; s.type = type; video.appendChild(s);
      });
      document.body.appendChild(video);
    }
    if (video.paused) { const p = video.play(); if (p && p.catch) p.catch(() => {}); }
  }

  function kick() { wakeLock(); playVideo(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kick); else kick();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') kick(); });
  // 自動再生が止められていても、画面をさわったときに必ず始める
  ['pointerdown', 'touchend', 'click'].forEach((ev) => addEventListener(ev, kick, { passive: true }));
  setInterval(() => { if (document.visibilityState === 'visible') kick(); }, 60000);
})();
