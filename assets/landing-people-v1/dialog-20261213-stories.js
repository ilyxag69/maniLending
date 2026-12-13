function initStories(hero) {
  const visual = hero.querySelector(".mh-visual");
  const status = hero.querySelector(".mh-status");
  const controls = [...hero.querySelectorAll(".mh-indicator")];
  const scenes = [...hero.querySelectorAll(".mh-scene")];
  const parts = [
    [...hero.querySelectorAll(".mh-title")],
    scenes,
    [...hero.querySelectorAll(".mh-description")],
  ];
  const images = scenes.map(scene => [...scene.querySelectorAll("img")]);
  const loads = new WeakMap();
  const duration = 7600;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  motion.addEventListener("change", schedule);
  const imageTimeout = 3600;

  let active = 0;
  let timer;
  let selection = 0;
  let selecting = false;
  let visible = !("IntersectionObserver" in window);
  let keyboard = false;
  let indicatorFocused = false;
  let gesture;

  function decode(image) {
    return new Promise(resolve => {
      function finish(ready) {
        clearTimeout(deadline);
        image.removeEventListener("load", loaded);
        image.removeEventListener("error", failed);
        resolve(ready);
      }

      const loaded = () => finish(image.naturalWidth > 0);
      const failed = () => finish(false);
      const deadline = setTimeout(failed, imageTimeout);
      if (typeof image.decode === "function") {
        image.decode().then(loaded, () => finish(image.complete && image.naturalWidth > 0));
      } else if (image.complete) {
        loaded();
      } else {
        image.addEventListener("load", loaded);
        image.addEventListener("error", failed);
      }
    });
  }

  async function fetchImage(image) {
    if (!image.getAttribute("src")) {
      image.setAttribute("fetchpriority", "low");
      if (image.dataset.srcset) image.srcset = image.dataset.srcset;
      image.src = image.dataset.src;
    }
    if (await decode(image)) return true;

    // At some viewport widths only the responsive variant has failed.
    if (image.hasAttribute("srcset")) {
      image.removeAttribute("srcset");
      if (await decode(image)) return true;
    }
    if (image.dataset.src) image.removeAttribute("src");
    return false;
  }

  function load(image) {
    const existing = loads.get(image);
    if (existing) return existing;
    const promise = fetchImage(image).then(ready => {
      if (!ready) loads.delete(image);
      return ready;
    });
    loads.set(image, promise);
    return promise;
  }

  function prepare(index) {
    const [photo, ...details] = images[index];
    for (const image of details) {
      const detail = image.closest(".mh-phone, .mh-screen-detail");
      if (image.naturalWidth === 0) detail.hidden = true;
      void load(image).then(ready => { detail.hidden = !ready; });
    }
    return load(photo);
  }

  function canRotate() {
    return !motion.matches && visible && !document.hidden && !indicatorFocused && !gesture;
  }

  function next(index = active) {
    return (index + 1) % scenes.length;
  }

  function disarm() {
    clearTimeout(timer);
    hero.removeAttribute("data-story-playing");
  }

  function schedule() {
    disarm();
    if (selecting || !canRotate()) return;
    // Restart the indicator animation even when the visitor picks the active story.
    void hero.offsetWidth;
    hero.setAttribute("data-story-playing", "");
    timer = setTimeout(() => void select(next()), duration);
    const idle = window.requestIdleCallback ?? (callback => setTimeout(callback, 400));
    idle(() => {
      if (canRotate() && !selecting) void prepare(next());
    }, { timeout: 1200 });
  }

  function render(index, manual) {
    active = index;
    for (const [position, control] of controls.entries()) {
      const current = position === index;
      control.setAttribute("aria-current", String(current));
      for (const group of parts) {
        group[position].toggleAttribute("data-current", current);
        group[position].setAttribute("aria-hidden", String(!current));
      }
    }
    if (manual) status.textContent = controls[index].dataset.name;
  }

  async function select(index, manual = false) {
    const request = ++selection;
    selecting = true;
    disarm();
    const attempts = manual ? 1 : scenes.length - 1;
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      if (!manual && !canRotate()) break;
      const ready = await prepare(index);
      if (request !== selection) return;
      if (ready && (manual || canRotate())) {
        render(index, manual);
        break;
      }
      index = next(index);
    }
    selecting = false;
    schedule();
  }

  function syncFocus() {
    const focused = keyboard && controls.includes(document.activeElement);
    if (indicatorFocused === focused) return;
    indicatorFocused = focused;
    schedule();
  }

  function cancelSwipe(event) {
    if (gesture?.id !== event.pointerId) return;
    gesture = undefined;
    schedule();
  }

  visual.addEventListener("pointerdown", event => {
    if (event.pointerType !== "touch") return;
    if (!event.isPrimary) {
      // Two fingers on the photo are a zoom gesture.
      if (!gesture) return;
      gesture = undefined;
      schedule();
      return;
    }
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
    disarm();
  }, { passive: true });

  visual.addEventListener("pointerup", event => {
    if (gesture?.id !== event.pointerId) return;
    const horizontal = event.clientX - gesture.x;
    const vertical = event.clientY - gesture.y;
    gesture = undefined;
    if (Math.abs(horizontal) < 44 || Math.abs(horizontal) < 1.35 * Math.abs(vertical)) {
      schedule();
      return;
    }
    const index = horizontal < 0 ? next() : (active + scenes.length - 1) % scenes.length;
    void select(index, true);
  }, { passive: true });
  visual.addEventListener("pointercancel", cancelSwipe, { passive: true });
  visual.addEventListener("lostpointercapture", cancelSwipe, { passive: true });

  document.addEventListener("keydown", event => {
    if (event.key === "Tab") keyboard = true;
  }, true);
  hero.addEventListener("focusin", syncFocus);
  hero.addEventListener("focusout", () => queueMicrotask(syncFocus));
  for (const [index, control] of controls.entries()) {
    control.addEventListener("click", event => {
      keyboard = event.detail === 0;
      syncFocus();
      void select(index, true);
    });
    control.addEventListener("keydown", event => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (!step) return;
      event.preventDefault();
      keyboard = true;
      const target = (index + step + controls.length) % controls.length;
      controls[target].focus();
      void select(target, true);
    });
  }
  document.addEventListener("visibilitychange", schedule);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].intersectionRatio >= 0.25;
      schedule();
    }, { threshold: 0.25 }).observe(visual);
    new IntersectionObserver(entries => {
      document.body.toggleAttribute("data-hero-cta-screen", entries[entries.length - 1].isIntersecting);
    }, { rootMargin: "-78px 0px 0px" }).observe(hero.querySelector(".mh-cta"));
  }

  function openLinkedScene() {
    const match = location.hash.match(/^#scenario-([a-z]+)$/);
    if (!match) return;
    const originalNames = { receipt: "spending", banks: "accounts", operations: "receipts", documents: "receipts" };
    const key = originalNames[match[1]] ?? match[1];
    const index = scenes.findIndex(scene => scene.dataset.key === key);
    if (index >= 0) void select(index, true);
  }

  hero.style.setProperty("--mh-duration", duration + "ms");
  window.addEventListener("hashchange", openLinkedScene);
  openLinkedScene();
  schedule();
  void prepare(0).then(ready => {
    if (!ready && active === 0 && !selecting && canRotate()) void select(next());
  });
}

const hero = document.querySelector("#about.mani-story-hero");
if (hero) initStories(hero);

if (matchMedia("(min-width: 900px)").matches) {
  document.querySelectorAll("#interface .growth-step").forEach(step => {
    step.removeAttribute("name");
    step.open = true;
  });
}
