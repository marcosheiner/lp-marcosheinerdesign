'use strict';

// Os efeitos são rearmados fora da tela e repetidos a cada retorno.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const revealElements = document.querySelectorAll('.reveal');
const headings = document.querySelectorAll('h1, h2');
const floatingButtons = document.querySelectorAll('.button, .social-link, .carousel-next');
const counterGroup = document.querySelector('.hero-stats');
const counters = Array.from(document.querySelectorAll('.stat-counter'), (element) => ({ element, target: Number(element.dataset.count) }))
  .filter(({ target }) => Number.isFinite(target) && target >= 0);
let counterFrame = 0;
const setCounters = (progress) => {
  counters.forEach(({ element, target }) => { element.textContent = `+${Math.floor(target * progress)}`; });
};
const stopCounters = (progress) => {
  if (counterFrame) cancelAnimationFrame(counterFrame);
  counterFrame = 0;
  setCounters(progress);
};
const startCounters = () => {
  stopCounters(0);
  if (!counters.length || reducedMotion.matches || typeof requestAnimationFrame !== 'function') {
    setCounters(1);
    return;
  }
  let started;
  const tickCounters = (time) => {
    if (reducedMotion.matches) {
      stopCounters(1);
      return;
    }
    if (started === undefined) started = time;
    const progress = Math.min(1, (time - started) / 1600);
    setCounters(1 - (1 - progress) ** 3);
    if (progress < 1) counterFrame = requestAnimationFrame(tickCounters);
    else counterFrame = 0;
  };
  counterFrame = requestAnimationFrame(tickCounters);
};

const animationTargets = new Map();
revealElements.forEach((element) => animationTargets.set(element, 'content'));
headings.forEach((element) => animationTargets.set(element, 'title'));
floatingButtons.forEach((element) => animationTargets.set(element, 'button'));
if (counterGroup && counters.length) animationTargets.set(counterGroup, 'counters');
let animationObserver;
const activeAnimations = new Set();
const resetAnimation = (element, type) => {
  if (type === 'content') element.classList.add('is-waiting');
  else if (type === 'title') {
    element.classList.remove('is-title-revealed');
    element.classList.add('is-title-waiting');
  } else if (type === 'button') element.classList.remove('is-floating-visible');
  else stopCounters(0);
};
const playAnimation = (element, type) => {
  if (type === 'content') element.classList.remove('is-waiting');
  else if (type === 'title') {
    element.classList.remove('is-title-waiting');
    element.classList.add('is-title-revealed');
  } else if (type === 'button') element.classList.add('is-floating-visible');
  else startCounters();
};
const showStaticAnimations = () => {
  animationObserver?.disconnect();
  activeAnimations.clear();
  revealElements.forEach((element) => element.classList.remove('is-waiting'));
  headings.forEach((heading) => heading.classList.remove('is-title-waiting', 'is-title-revealed'));
  floatingButtons.forEach((button) => button.classList.remove('float-ready', 'is-floating-visible'));
  stopCounters(1);
};
const enableAnimations = () => {
  animationObserver?.disconnect();
  activeAnimations.clear();
  headings.forEach((heading) => heading.classList.add('word-reveal'));
  if (!('IntersectionObserver' in window)) {
    animationTargets.forEach((type, element) => playAnimation(element, type));
    if (!counterGroup) startCounters();
    return;
  }
  animationObserver = new IntersectionObserver((entries) => {
    if (reducedMotion.matches) return;
    entries.forEach((entry) => {
      const type = animationTargets.get(entry.target);
      const threshold = type === 'title' ? 0.15 : 0.08;
      if (entry.isIntersecting && entry.intersectionRatio >= threshold) {
        if (!activeAnimations.has(entry.target)) {
          activeAnimations.add(entry.target);
          playAnimation(entry.target, type);
        }
      } else if (!entry.isIntersecting) {
        activeAnimations.delete(entry.target);
        resetAnimation(entry.target, type);
      }
    });
  }, { threshold: [0, 0.08, 0.15] });
  animationTargets.forEach((type, element) => {
    if (type === 'button') element.classList.add('float-ready');
    resetAnimation(element, type);
    animationObserver.observe(element);
  });
  if (!counterGroup) startCounters();
};
if (reducedMotion.matches) showStaticAnimations();
else enableAnimations();

// Amortecimento da roda do mouse, sem transformar ou fixar o conteúdo da página.
function setupSmoothScrolling() {
  if (typeof requestAnimationFrame !== 'function') return () => {};
  let frame = 0;
  let target = window.scrollY;
  let animatedY = window.scrollY;
  let lastTime = 0;
  let lastWrittenY = window.scrollY;
  const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const stop = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    target = window.scrollY;
    animatedY = window.scrollY;
  };
  const tick = (time) => {
    if (reducedMotion.matches) { stop(); return; }
    target = Math.max(0, Math.min(target, maxScroll()));
    const elapsed = lastTime ? Math.min(64, time - lastTime) : 16.7;
    lastTime = time;
    const distance = target - animatedY;
    animatedY = Math.abs(distance) < 0.5 ? target : animatedY + distance * (1 - Math.exp(-elapsed / 100));
    lastWrittenY = animatedY;
    window.scrollTo({ top: lastWrittenY, behavior: 'instant' });
    if (Math.abs(target - animatedY) < 0.5) {
      window.scrollTo({ top: target, behavior: 'instant' });
      stop();
    } else frame = requestAnimationFrame(tick);
  };
  const nestedCanScroll = (element, delta) => {
    for (let node = element; node && node !== document.body && node !== document.documentElement; node = node.parentElement) {
      if (node.scrollHeight > node.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(node).overflowY)) {
        if (delta < 0 ? node.scrollTop > 0 : node.scrollTop < node.scrollHeight - node.clientHeight - 1) return true;
      }
    }
    return false;
  };
  window.addEventListener('wheel', (event) => {
    if (reducedMotion.matches || event.defaultPrevented || !event.cancelable || event.ctrlKey || event.metaKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) {
      stop();
      return;
    }
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
    const delta = event.deltaY * unit;
    if (nestedCanScroll(event.target, delta)) { stop(); return; }
    const current = window.scrollY;
    const limit = maxScroll();
    if ((delta < 0 && current <= 0) || (delta > 0 && current >= limit)) { stop(); return; }
    event.preventDefault();
    if (!frame) {
      target = current;
      animatedY = current;
      lastWrittenY = current;
    }
    target = Math.max(0, Math.min(target + delta, limit));
    if (!frame) frame = requestAnimationFrame(tick);
  }, { passive: false });
  window.addEventListener('scroll', () => {
    if (frame && Math.abs(window.scrollY - lastWrittenY) > 2) stop();
  }, { passive: true });
  window.addEventListener('pointerdown', stop, { passive: true });
  window.addEventListener('touchstart', stop, { passive: true });
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) stop();
  });
  window.addEventListener('resize', stop, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  return stop;
}
const stopSmoothScrolling = setupSmoothScrolling();
reducedMotion.addEventListener?.('change', () => {
  stopSmoothScrolling();
  if (reducedMotion.matches) showStaticAnimations();
  else enableAnimations();
});

// Os cards podem ser duplicados no HTML sem alterar a navegação.
const gallery = document.querySelector('.project-gallery');
const nextButton = document.querySelector('.carousel-next');
if (gallery && nextButton) {
  const maxScroll = () => Math.max(0, gallery.scrollWidth - gallery.clientWidth);
  const clamp = (value) => Math.max(0, Math.min(value, maxScroll()));
  const positions = () => {
    const inset = parseFloat(getComputedStyle(gallery).paddingLeft) || 0;
    return [...new Set([0, ...Array.from(gallery.querySelectorAll('.project-card'), (card) => clamp(card.offsetLeft - inset))])];
  };
  const nearestPosition = (value) => positions().reduce((nearest, position) => Math.abs(position - value) < Math.abs(nearest - value) ? position : nearest, 0);
  const scrollTo = (left) => gallery.scrollTo({ left: clamp(left), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  const atEnd = () => gallery.scrollLeft >= maxScroll() - 3;
  const moveByCard = (direction) => {
    const stops = positions();
    const target = direction > 0
      ? stops.find((position) => position > gallery.scrollLeft + 3)
      : stops.reverse().find((position) => position < gallery.scrollLeft - 3);
    scrollTo(target ?? (direction > 0 ? maxScroll() : 0));
  };
  const updateGalleryButton = () => {
    const end = atEnd();
    nextButton.disabled = maxScroll() <= 3;
    nextButton.classList.toggle('is-at-end', end);
    nextButton.setAttribute('aria-label', end ? 'Voltar ao primeiro projeto' : 'Ver próximo projeto');
  };

  let wheelTarget = null;
  let wheelStart = 0;
  let wheelTimer;
  const stopWheel = () => {
    clearTimeout(wheelTimer);
    wheelTarget = null;
    gallery.classList.remove('is-wheeling');
  };
  nextButton.addEventListener('click', () => {
    stopWheel();
    if (atEnd()) scrollTo(0);
    else moveByCard(1);
  });
  gallery.addEventListener('keydown', (event) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    stopWheel();
    if (event.key === 'Home') scrollTo(0);
    else if (event.key === 'End') scrollTo(maxScroll());
    else moveByCard(event.key === 'ArrowRight' ? 1 : -1);
  });

  // O toque e o trackpad horizontal usam a rolagem nativa. A roda vertical move os feeds.
  gallery.addEventListener('wheel', (event) => {
    if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? gallery.clientWidth : 1;
    const from = wheelTarget ?? gallery.scrollLeft;
    const target = clamp(from + event.deltaY * unit);
    if (Math.abs(target - from) < 1) return; // Libera a rolagem da página nas extremidades.
    event.preventDefault();
    if (wheelTarget === null) wheelStart = nearestPosition(from);
    wheelTarget = target;
    gallery.classList.add('is-wheeling');
    scrollTo(target);
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => {
      let stop = nearestPosition(wheelTarget);
      if (stop === wheelStart && Math.abs(wheelTarget - wheelStart) > 8) {
        const stops = positions();
        stop = stops[stops.indexOf(wheelStart) + Math.sign(wheelTarget - wheelStart)] ?? stop;
      }
      stopWheel();
      scrollTo(stop);
    }, 180);
  }, { passive: false });

  let drag = null;
  let suppressClick = false;
  gallery.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    stopWheel();
    drag = { id: event.pointerId, x: event.clientX, left: gallery.scrollLeft, moved: false };
  });
  gallery.addEventListener('pointermove', (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const distance = event.clientX - drag.x;
    if (!drag.moved && Math.abs(distance) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      gallery.setPointerCapture(event.pointerId);
      gallery.classList.add('is-dragging');
    }
    event.preventDefault();
    gallery.scrollLeft = clamp(drag.left - distance);
  });
  const finishDrag = (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const moved = drag.moved;
    drag = null;
    gallery.classList.remove('is-dragging');
    if (gallery.hasPointerCapture(event.pointerId)) gallery.releasePointerCapture(event.pointerId);
    if (moved) {
      suppressClick = true;
      scrollTo(nearestPosition(gallery.scrollLeft));
      setTimeout(() => { suppressClick = false; }, 0);
    }
  };
  gallery.addEventListener('pointerup', finishDrag);
  gallery.addEventListener('pointercancel', finishDrag);
  gallery.addEventListener('lostpointercapture', finishDrag);
  gallery.addEventListener('pointerleave', (event) => {
    if (drag && !drag.moved) finishDrag(event);
  });
  gallery.addEventListener('dragstart', (event) => event.preventDefault());
  gallery.addEventListener('click', (event) => {
    if (suppressClick) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
  gallery.addEventListener('scroll', updateGalleryButton, { passive: true });
  window.addEventListener('resize', () => {
    stopWheel();
    updateGalleryButton();
  }, { passive: true });
  updateGalleryButton();
}

// Inclinação 3D: o JS mede o mouse; o CSS inclina e suaviza a capa.
const tiltCards = document.querySelectorAll('.fx-tilt');
const precisePointer = window.matchMedia('(any-hover: hover) and (any-pointer: fine)');
const activeTilts = new Set();
const resetCardTilt = (element) => {
  if (!activeTilts.has(element)) return;
  element.classList.remove('is-tilting');
  element.style.removeProperty('--tilt-x');
  element.style.removeProperty('--tilt-y');
  activeTilts.delete(element);
};
const resetCardTilts = () => activeTilts.forEach(resetCardTilt);
tiltCards.forEach((element) => {
  // A moldura não gira: a medição permanece estável enquanto a capa se move.
  const frame = element.closest('.project-card') || element;
  frame.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || reducedMotion.matches || !precisePointer.matches || gallery?.classList.contains('is-dragging') || gallery?.classList.contains('is-wheeling')) {
      resetCardTilt(element);
      return;
    }
    if (event.buttons) return; // Mantém a superfície estável durante um clique normal.
    const bounds = frame.getBoundingClientRect();
    if (!bounds.width || !bounds.height) {
      resetCardTilt(element);
      return;
    }
    const x = Math.max(-0.5, Math.min(0.5, (event.clientX - bounds.left) / bounds.width - 0.5));
    const y = Math.max(-0.5, Math.min(0.5, (event.clientY - bounds.top) / bounds.height - 0.5));
    const strength = 14;
    element.style.setProperty('--tilt-y', `${(x * strength).toFixed(3)}deg`);
    element.style.setProperty('--tilt-x', `${(-y * strength).toFixed(3)}deg`);
    activeTilts.add(element);
    element.classList.add('is-tilting');
  });
  frame.addEventListener('pointerleave', () => resetCardTilt(element));
  frame.addEventListener('pointercancel', () => resetCardTilt(element));
});
gallery?.addEventListener('pointermove', () => {
  if (gallery.classList.contains('is-dragging')) resetCardTilts();
}, { passive: true });
gallery?.addEventListener('scroll', resetCardTilts, { passive: true });
window.addEventListener('scroll', resetCardTilts, { passive: true });
window.addEventListener('resize', resetCardTilts, { passive: true });
window.addEventListener('blur', resetCardTilts);
reducedMotion.addEventListener?.('change', resetCardTilts);
precisePointer.addEventListener?.('change', resetCardTilts);
