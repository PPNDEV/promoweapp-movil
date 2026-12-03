import React from "../vendor/react.js";
import { s as useLocation } from "../vendor/react-vendor-Dn9scbJl.js";

const entrySelector = [
  ".section-header", ".page-banner-title", ".info-section-header", ".explore-hero h1", ".explore-results-heading",
  ".activity-card", ".evento-card", ".info-card", ".explore-card", ".galeria-item",
  ".admin-kpi-card", ".admin-module-card", ".admin-topbar h1", ".auth-panel-header", ".auth-fieldset legend",
].join(",");

export default function MotionEffects() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    const root = document.getElementById("root");
    if (!root || !Element.prototype.animate) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const seen = new WeakSet();
    const running = new Set();
    let frame = 0;
    const play = (element, keyframes, options) => {
      const animation = element.animate(keyframes, { id: "promo-enter", duration: 480, easing: "cubic-bezier(.2,.75,.25,1)", ...options });
      running.add(animation);
      animation.finished.catch(() => {}).finally(() => running.delete(animation));
    };
    const intersection = new IntersectionObserver(entries => {
      let index = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting || preference.matches) continue;
        intersection.unobserve(entry.target);
        // No permanent hidden state: the page remains usable without observers
        // or animations, and each card enters only once per route visit.
        play(entry.target, [{ opacity: .35, translate: "0 18px" }, { opacity: 1, translate: "0 0" }], {
          delay: Math.min(index++, 5) * 45,
        });
      }
    }, { threshold: .08, rootMargin: "0px 0px -18px 0px" });
    const scan = () => {
      frame = 0;
      if (preference.matches) return;
      root.querySelectorAll(entrySelector).forEach(element => {
        if (seen.has(element)) return;
        seen.add(element);
        intersection.observe(element);
      });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(scan); };
    const mutation = new MutationObserver(schedule);
    const update = () => {
      if (preference.matches) {
        intersection.disconnect();
        running.forEach(animation => animation.cancel());
      } else schedule();
    };
    mutation.observe(root, { childList: true, subtree: true });
    preference.addEventListener("change", update);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      mutation.disconnect();
      intersection.disconnect();
      preference.removeEventListener("change", update);
      running.forEach(animation => animation.cancel());
    };
  }, [pathname]);
  return null;
}
