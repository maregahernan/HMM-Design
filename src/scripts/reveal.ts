// Animaciones de entrada: cada [data-reveal] recibe .in una sola vez, cuando entra en pantalla.
// data-after="<selector>": si ese grupo se está animando, espera a que termine.
// Sin JS o con "reducir movimiento" no se agrega .anim y todo se ve estático.
const targets = document.querySelectorAll<HTMLElement>('[data-reveal]');
if (targets.length && 'IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  document.documentElement.classList.add('anim');

  const show = (el: HTMLElement) => {
    el.classList.add('in');
    const last = el.lastElementChild;
    if (!last) return el.classList.add('done');
    const end = (e: AnimationEvent) => {
      if (e.target !== last || e.pseudoElement) return;
      el.classList.add('done');
      el.removeEventListener('animationend', end);
      el.dispatchEvent(new Event('reveal:done'));
    };
    el.addEventListener('animationend', end);
  };

  const io = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      io.unobserve(target);
      const el = target as HTMLElement;
      const prev = el.dataset.after ? document.querySelector<HTMLElement>(el.dataset.after) : null;
      if (prev?.classList.contains('in') && !prev.classList.contains('done')) prev.addEventListener('reveal:done', () => show(el), { once: true });
      else show(el);
    }
  }, { rootMargin: '0px 0px -15% 0px' });
  targets.forEach((t) => io.observe(t));
}
