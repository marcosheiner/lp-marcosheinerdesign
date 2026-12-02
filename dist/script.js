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

// A galeria mantém exatamente os dois espaços do layout. Funciona também por toque e teclado.
const gallery = document.querySelector('.project-gallery');
const nextButton = document.querySelector('.carousel-next');
if (gallery && nextButton) {
  const atEnd = () => gallery.scrollLeft >= gallery.scrollWidth - gallery.clientWidth - 3;
  const updateGalleryButton = () => {
    const end = atEnd();
    nextButton.classList.toggle('is-at-end', end);
    nextButton.setAttribute('aria-label', end ? 'Voltar ao primeiro projeto' : 'Ver próximo projeto');
  };
  nextButton.addEventListener('click', () => {
    gallery.scrollTo({ left: atEnd() ? 0 : gallery.scrollWidth, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  });
  gallery.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      gallery.scrollTo({ left: event.key === 'ArrowRight' ? gallery.scrollWidth : 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    }
  });
  gallery.addEventListener('scroll', updateGalleryButton, { passive: true });
  window.addEventListener('resize', updateGalleryButton, { passive: true });
  updateGalleryButton();
}
