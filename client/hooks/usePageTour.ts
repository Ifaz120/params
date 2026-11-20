"use client";

// Runs a page's product tour with Driver.js.
//
//   const { start } = usePageTour("balance", !loading);
//
// - The tour starts BY ITSELF once, the first time a signed-in user opens the
//   page (when `ready` is true, the user has not seen it, and has not chosen
//   "Skip all tours"). Opening the page with `?tour=1` (the links on the Help
//   page) runs it as a replay instead, whatever was seen before. Finishing or skipping it is saved on their account, so
//   it never comes back on another device either.
// - `start()` runs it again on demand (the ? button), without saving anything
//   new and without the "Skip all tours" link.
// - Leaving the page in the middle closes the tour but does not count it as
//   seen, so it will be offered again next visit.
import { useCallback, useEffect, useRef } from "react";
import { driver, type DriveStep, type Driver } from "driver.js";
import { useAuth } from "@/app/context/AuthContext";
import { markTourSeen, skipAllTours } from "@/lib/account";
import { TOURS, type TourName } from "@/lib/tours";

// Wait a moment after the page is ready so the content has settled and the
// tour does not pop up on top of the loading animation.
const AUTO_START_DELAY_MS = 800;

// Remembered for this browser tab, so a failed save cannot make a tour
// start over and over, and a tour never starts twice in one visit.
const handledThisSession = new Set<TourName>();
let activeDriver: Driver | null = null;

// An element is usable when it is really on screen. The phone tab bar and
// the desktop sidebar both carry the same data-tour value; only one of them
// is visible at a time (the other is hidden or slid off screen).
function isUsable(el: Element) {
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;
  if (rect.right <= 0 || rect.left >= window.innerWidth) return false;
  return getComputedStyle(el).visibility !== "hidden";
}

function findTarget(target: string): Element | null {
  const matches = document.querySelectorAll(`[data-tour="${target}"]`);
  for (const el of matches) if (isUsable(el)) return el;
  return null;
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function usePageTour(tour: TourName, ready: boolean) {
  const { user, setUser } = useAuth();
  const driverRef = useRef<Driver | null>(null);

  // Keep the latest values for the callbacks without restarting the timer.
  const latest = useRef({ user, setUser });
  useEffect(() => {
    latest.current = { user, setUser };
  });

  const run = useCallback(
    (auto: boolean) => {
      const definition = TOURS[tour];
      if (!definition || activeDriver?.isActive()) return false;

      const steps: DriveStep[] = definition.steps
        // A step with a target is kept only if that element is on screen.
        // A step without a target is a centred message (like a welcome).
        .filter((step) => !step.target || findTarget(step.target))
        .map((step) => {
          const target = step.target;
          return {
            // A function, so the tour finds the element again if React replaced it.
            element: target
              ? () => findTarget(target) ?? document.body
              : undefined,
            popover: {
              title: step.title,
              description: step.description,
              side: step.side ?? "bottom",
              align: "center" as const,
            },
          };
        });

      // Only a welcome message and nothing to point at: not worth showing.
      if (!steps.some((step) => step.element)) return false;

      if (steps.length === 0) return false;

      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        handledThisSession.add(tour);
        if (!auto) return; // a replay saves nothing
        markTourSeen(tour)
          .then((updated) => latest.current.setUser(updated))
          .catch(() => {
            // Not worth bothering the user; handledThisSession stops a repeat.
          });
      };

      const reduced = prefersReducedMotion();

      const tourDriver = driver({
        steps,
        animate: !reduced,
        smoothScroll: !reduced,
        overlayColor: "#07050f",
        overlayOpacity: 0.62,
        stagePadding: 6,
        stageRadius: 14,
        popoverOffset: 14,
        // A stray tap outside the popup must not end the tour on a phone.
        overlayClickBehavior: "none",
        showButtons: ["previous", "next"],
        showProgress: true,
        progressText: "{{current}} of {{total}}",
        nextBtnText: "Next",
        prevBtnText: "Previous",
        doneBtnText: "Done",
        popoverClass: "params-tour",
        onPopoverRender: (popover, { driver: d }) => {
          const isFirst = d.isFirstStep();
          popover.wrapper.classList.toggle("params-tour-first", isFirst);

          // Top row: "2 of 5" on the left, "Skip tour" on the right.
          const top = document.createElement("div");
          top.className = "params-tour-top";
          top.appendChild(popover.progress);

          const skip = document.createElement("button");
          skip.type = "button";
          skip.className = "params-tour-skip";
          skip.textContent = "Skip tour";
          skip.addEventListener("click", () => {
            finish();
            d.destroy();
          });
          top.appendChild(skip);
          popover.wrapper.insertBefore(top, popover.title);

          // On the very first step of a tour that started by itself, offer
          // to turn tours off completely.
          if (auto && isFirst) {
            const all = document.createElement("button");
            all.type = "button";
            all.className = "params-tour-skip-all";
            all.textContent = "Don't show tours again";
            all.addEventListener("click", () => {
              finished = true;
              handledThisSession.add(tour);
              skipAllTours()
                .then((updated) => latest.current.setUser(updated))
                .catch(() => {});
              d.destroy();
            });
            popover.wrapper.appendChild(all);
          }
        },
        onDestroyed: (_el, _step, { reason }) => {
          // Done, the Escape key and similar all count as seen. Closing
          // because the page was left (reason "api") does not.
          if (reason && reason !== "api" && reason !== "replaced") finish();
        },
      });

      activeDriver = tourDriver;
      driverRef.current = tourDriver;
      tourDriver.drive();
      return true;
    },
    [tour]
  );

  // Start by itself, once, on the first visit.
  const alreadySeen =
    !!user && (user.toursOptOut === true || (user.toursSeen ?? []).includes(tour));
  const eligible = !!user && !alreadySeen && !handledThisSession.has(tour);

  useEffect(() => {
    if (!ready) return;

    const timer = window.setTimeout(() => {
      // Do not interrupt someone who already opened a form.
      if (document.querySelector("[role='dialog']")) return;

      // "?tour=1" (from the Help page): replay it, then tidy the address.
      const url = new URL(window.location.href);
      if (url.searchParams.get("tour") === "1") {
        url.searchParams.delete("tour");
        window.history.replaceState(null, "", url.pathname + url.search + url.hash);
        run(false);
        return;
      }

      if (eligible) run(true);
    }, AUTO_START_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [ready, eligible, run]);

  // Leaving the page closes an open tour (without marking it as seen).
  useEffect(() => {
    return () => {
      const d = driverRef.current;
      if (d?.isActive()) d.destroy();
      if (activeDriver === d) activeDriver = null;
    };
  }, []);

  const start = useCallback(() => {
    run(false);
  }, [run]);

  return { start };
}
