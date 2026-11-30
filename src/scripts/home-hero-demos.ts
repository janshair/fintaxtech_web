const demo = document.querySelector<HTMLElement>('[data-hero-demo]');
const toggle = demo?.querySelector<HTMLButtonElement>('[data-hero-playback="demo"]');
const tablist = demo?.querySelector<HTMLElement>('[role="tablist"]');
const fallback = demo?.querySelector<HTMLElement>('[data-tab-fallback]');

if (demo && toggle) {
  const tabs = [...(tablist?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ?? [])];
  const panels = [...demo.querySelectorAll<HTMLElement>('[data-demo-panel]')].map((panel) => ({
    panel,
    scene: panel.querySelector<HTMLElement>('[data-demo-scene]'),
    steps: [...panel.querySelectorAll<HTMLElement>('[data-demo-step]')],
    viewButtons: [...panel.querySelectorAll<HTMLButtonElement>('[data-demo-view]')],
    views: [...panel.querySelectorAll<HTMLElement>('[data-demo-view-panel]')],
  }));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  let step = 0;
  let inView = !('IntersectionObserver' in window);
  let paused = false;
  let timer: number | undefined;

  const showStep = (next: number) => {
    const { scene, steps } = panels[active];
    if (!scene || !steps[next]) return;
    steps[step].inert = true;
    step = next;
    steps[step].inert = false;
    scene.dataset.stage = String(step);
  };

  const showView = (view: 'before' | 'after') => {
    const { scene, viewButtons, views } = panels[active];
    if (!scene) return;
    scene.dataset.view = view;
    for (const button of viewButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.demoView === view));
    }
    for (const panel of views) panel.inert = panel.dataset.demoViewPanel !== view;
  };

  const syncPlayback = () => {
    window.clearTimeout(timer);
    toggle.hidden = reduced.matches;
    toggle.toggleAttribute('data-paused', paused);
    toggle.setAttribute('aria-label', paused ? 'Play demonstration' : 'Pause demonstration');

    if (reduced.matches) {
      delete demo.dataset.playback;
      return;
    }
    const { panel, scene, steps } = panels[active];
    // Keep the current screen in place while a visitor is using its controls.
    if (
      !inView ||
      paused ||
      document.hidden ||
      scene?.dataset.view === 'before' ||
      panel.contains(document.activeElement)
    ) {
      if (demo.dataset.playback) demo.dataset.playback = 'paused';
      return;
    }
    demo.dataset.playback = 'running';
    if (steps.length) {
      timer = window.setTimeout(() => {
        showStep((step + 1) % steps.length);
        syncPlayback();
      }, Number(steps[step].dataset.delay));
    }
  };

  const selectTab = (index: number) => {
    if (index !== active) {
      tabs[active].setAttribute('aria-selected', 'false');
      tabs[active].tabIndex = -1;
      panels[active].panel.inert = true;
      showStep(0);
      showView('after');
      active = index;
      tabs[active].setAttribute('aria-selected', 'true');
      tabs[active].tabIndex = 0;
      panels[active].panel.inert = false;
    }
    tabs[active].focus();
    syncPlayback();
  };

  for (const [index, tab] of tabs.entries()) {
    tab.addEventListener('click', () => selectTab(index));
  }
  tablist?.addEventListener('keydown', (event) => {
    const length = tabs.length;
    const previous = (active - 1 + length) % length;
    const next = (active + 1) % length;
    switch (event.key) {
      case 'ArrowLeft':
        selectTab(previous);
        break;
      case 'ArrowRight':
        selectTab(next);
        break;
      case 'Home':
        selectTab(0);
        break;
      case 'End':
        selectTab(length - 1);
        break;
      default:
        return;
    }
    event.preventDefault();
  });

  demo.addEventListener('click', (event) => {
    const target = event.target as Element;
    const viewButton = target.closest<HTMLButtonElement>('[data-demo-view]');
    const { steps, viewButtons } = panels[active];
    if (viewButton && viewButtons.includes(viewButton)) {
      showView(viewButton.dataset.demoView === 'before' ? 'before' : 'after');
      syncPlayback();
      return;
    }
    const action = target.closest<HTMLButtonElement>('[data-demo-go]');
    if (!action || !steps[step]?.contains(action)) return;
    paused = true;
    showStep(Number(action.dataset.demoGo));
    steps[step].querySelector<HTMLElement>('[data-demo-focus]')?.focus({ preventScroll: true });
    syncPlayback();
  });
  toggle.addEventListener('click', () => {
    paused = !paused;
    syncPlayback();
  });
  demo.addEventListener('focusin', syncPlayback);
  demo.addEventListener('focusout', () => queueMicrotask(syncPlayback));
  reduced.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting && entry.intersectionRatio >= 0.25;
        syncPlayback();
      },
      { threshold: [0, 0.25] },
    );
    observer.observe(demo);
  }

  if (fallback) fallback.hidden = true;
  if (tablist) tablist.hidden = false;
  syncPlayback();
}
