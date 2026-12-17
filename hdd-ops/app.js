(() => {
  const links = [...document.querySelectorAll('.topnav a')];
  const targets = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if (targets.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        links.forEach((a) => a.removeAttribute('aria-current'));
        const link = links.find((a) => a.getAttribute('href') === '#' + e.target.id);
        if (link) link.setAttribute('aria-current', 'true');
      }
    }, { rootMargin: '-45% 0px -50% 0px' });
    targets.forEach((t) => io.observe(t));
  }

  const track = document.getElementById('guide-track');
  const cursor = document.getElementById('guide-cursor');
  const steps = [...document.querySelectorAll('.guide-step')];
  const progress = document.getElementById('guide-progress');
  const prevBtn = document.getElementById('guide-prev');
  const nextBtn = document.getElementById('guide-next');
  if (!track || !cursor || !steps.length) return;

  let index = 0;

  function place() {
    const box = track.getBoundingClientRect();
    const item = steps[index].getBoundingClientRect();
    cursor.style.transform = `translate(${item.left - box.left - 38}px, ${item.top - box.top + 20}px)`;
  }

  function render() {
    steps.forEach((s, i) => {
      if (i === index) s.setAttribute('aria-current', 'step');
      else s.removeAttribute('aria-current');
    });
    progress.textContent = `第 ${index + 1} 步 / 共 ${steps.length} 步`;
    prevBtn.disabled = index === 0;
    nextBtn.disabled = index === steps.length - 1;
    nextBtn.textContent = index === steps.length - 1 ? '已完成' : '下一步';
    place();
  }

  steps.forEach((s, i) => s.addEventListener('click', () => { index = i; render(); }));
  prevBtn.addEventListener('click', () => { if (index > 0) { index -= 1; render(); } });
  nextBtn.addEventListener('click', () => { if (index < steps.length - 1) { index += 1; render(); } });
  window.addEventListener('resize', place);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
  render();
})();
