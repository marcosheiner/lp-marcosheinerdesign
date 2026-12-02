(() => {
  'use strict';

  const video = document.querySelector('.hero-video');
  const button = document.querySelector('.hero-video-play');
  if (!video || !button) return;

  const visible = () => {
    const bounds = video.getBoundingClientRect();
    return !document.hidden && bounds.bottom > 0 && bounds.top < window.innerHeight;
  };
  const showPlayButton = () => {
    if (visible()) button.hidden = false;
  };
  const play = () => {
    if (!visible()) return;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    try {
      const playback = video.play();
      if (playback && typeof playback.then === 'function') {
        playback.then(() => { button.hidden = true; }, showPlayButton);
      }
    } catch {
      showPlayButton();
    }
  };

  // A ação de toque permite reproduzir quando o Safari bloqueia o autoplay.
  button.addEventListener('click', play);
  video.addEventListener('playing', () => { button.hidden = true; });
  video.addEventListener('pause', showPlayButton);
  video.addEventListener('canplay', play, { once: true });
  window.addEventListener('pageshow', play);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) play(); });
  play();
})();
