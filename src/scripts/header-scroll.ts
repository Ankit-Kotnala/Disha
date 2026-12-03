const header = document.querySelector<HTMLElement>(".site-header");

if (header) {
  let previousY = window.scrollY;
  let direction = 0;
  let distance = 0;
  let frame = 0;

  const syncHeaderHeight = () => {
    header.style.setProperty("--scroll-header-height", `${Math.ceil(header.getBoundingClientRect().height)}px`);
  };

  syncHeaderHeight();
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(syncHeaderHeight).observe(header);
  }

  window.addEventListener("scroll", () => {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      const currentY = window.scrollY;
      const delta = currentY - previousY;
      previousY = currentY;

      if (currentY <= 72) {
        direction = 0;
        distance = 0;
        header.classList.remove("is-scroll-hidden");
        return;
      }

      const nextDirection = Math.sign(delta);
      if (!nextDirection) return;
      if (nextDirection !== direction) {
        direction = nextDirection;
        distance = 0;
      }
      distance += Math.abs(delta);

      // Ignore small trackpad/touch movement so the header does not flicker.
      if (distance < 12) return;
      header.classList.toggle("is-scroll-hidden", direction > 0);
    });
  }, { passive: true });

  window.addEventListener("resize", syncHeaderHeight, { passive: true });
}
