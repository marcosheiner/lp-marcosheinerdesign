'use strict';

// As animações só são ativadas quando há suporte e o visitante permite movimento.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const revealElements = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.remove('is-waiting');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  revealElements.forEach((element) => {
    if (element.getBoundingClientRect().top >= window.innerHeight) {
      element.classList.add('is-waiting');
      observer.observe(element);
    }
  });
  reducedMotion.addEventListener?.('change', () => {
    if (reducedMotion.matches) {
      revealElements.forEach((element) => element.classList.remove('is-waiting'));
      observer.disconnect();
    }
  });
}

// Os cards podem ser duplicados no HTML sem alterar a navegação.
const gallery = document.querySelector('.project-gallery');
const nextButton = document.querySelector('.carousel-next');
if (gallery && nextButton) {
  const maxScroll = () => Math.max(0, gallery.scrollWidth - gallery.clientWidth);
  const clamp = (value) => Math.max(0, Math.min(value, maxScroll()));
  const positions = () => [...new Set([0, ...Array.from(gallery.querySelectorAll('.project-card'), (card) => clamp(card.offsetLeft))])];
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
