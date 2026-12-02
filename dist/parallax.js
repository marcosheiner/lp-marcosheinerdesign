(() => {
  'use strict';

  if (typeof requestAnimationFrame !== 'function') return;
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const layers = Array.from(document.querySelectorAll('[data-parallax]'), (element) => ({
    element,
    anchor: element.closest(element.dataset.parallaxAnchor || 'section'),
    distance: Number(element.dataset.parallax),
    limit: Number(element.dataset.parallaxLimit) || 0,
    value: null,
  })).filter((layer) => layer.anchor && Number.isFinite(layer.distance));
  if (!layers.length) return;

  let frame = 0;
  const cancel = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };
  const update = () => {
    frame = 0;
    if (preference.matches || document.hidden) return;
    const viewport = window.innerHeight;
    const strength = window.innerWidth <= 900 ? 0.45 : 1;

    // Todas as leituras precedem as escritas. As referências não recebem o movimento.
    const measurements = layers.map((layer) => ({ layer, bounds: layer.anchor.getBoundingClientRect() }));
    measurements.forEach(({ layer, bounds }) => {
      if (!bounds.height || !viewport) {
        layer.element.style.removeProperty('--parallax-y');
        layer.element.classList.remove('is-parallax-active');
        layer.value = null;
        return;
      }
      const progress = Math.max(-1, Math.min(1, (viewport / 2 - bounds.top - bounds.height / 2) / ((viewport + bounds.height) / 2)));
      let distance = layer.distance * strength;
      if (layer.limit > 0) distance = Math.min(distance, bounds.height * layer.limit);
      const value = `${(progress * distance).toFixed(2)}px`;
      if (value !== layer.value) {
        layer.element.style.setProperty('--parallax-y', value);
        layer.value = value;
      }
      const margin = Math.max(160, Math.min(640, bounds.height * 0.35));
      layer.element.classList.toggle('is-parallax-active', bounds.bottom >= -margin && bounds.top <= viewport + margin);
    });
  };
  const schedule = () => {
    if (!frame && !preference.matches && !document.hidden) frame = requestAnimationFrame(update);
  };
  const configure = () => {
    cancel();
    layers.forEach(({ element }) => {
      element.classList.toggle('is-parallax-ready', !preference.matches);
      element.classList.remove('is-parallax-active');
      element.style.removeProperty('--parallax-y');
    });
    layers.forEach((layer) => { layer.value = null; });
    schedule();
  };

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('load', schedule);
  window.addEventListener('pageshow', schedule);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancel();
      layers.forEach(({ element }) => element.classList.remove('is-parallax-active'));
    } else schedule();
  });
  preference.addEventListener?.('change', configure);
  document.fonts?.ready?.then(schedule);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
  }
  configure();
})();
