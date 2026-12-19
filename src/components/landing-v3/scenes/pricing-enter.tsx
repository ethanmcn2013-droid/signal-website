"use client";
/**
 * Pick the plan that fits: the section's entrance. Hand-placed, not from the canvas port. Keep this file,
 * and its element after the #pricing section, when re-porting.
 *
 * Plan: landing-review/build/07-pricing.md, section 5. The markup is the page's (landing-v3.tsx); the rules
 * are pricing.css. Two triggers:
 *   - the heading, its line and the question (data-m, motion.css) land as the section comes into view;
 *   - the cards (data-pe parts) land as the cards come into view (rootMargin -12% at the bottom; eval run 4: the
 *     cards now stand whole while they wait, so their contents start as soon as they show, not once they are well in
 *     view). On a phone each card is its own trigger, so neither plays off screen.
 * Every part's delay is its --d (ms, from the cards' start), times --m-slow. A group's classes come off on
 * the last part's transitionend, not on a timer; a long backstop only covers a transition that never runs.
 *
 * At rest everything is simply there: that is what the server sends, what reduced motion and ?rest show,
 * and what a group shows when the visitor scrolls away mid-entrance or the keyboard arrives first. A group
 * is only primed (hidden) when it is out of view as the page starts. data-scene on the section says where
 * it is (waiting, playing, rest), for the capture harness.
 */
import { whenNear } from "../motion/when-near";
import { useEffect } from "react";
import { readMotion } from "../motion/scene";
import { setSlow } from "../film/slow";
import "./pricing.css";

/** The cards play from here: their top in the top 88% of the screen. */
const CARD_MARGIN = "0px 0px -12% 0px";
/** The heading keeps the page's section trigger. */
const HEAD_MARGIN = "0px 0px -20% 0px";
/** The phone layout, where each card is its own trigger (landing-v3.css breakpoint). */
const PHONE = "(max-width: 760px)";

type Group = {
  /** What the observer watches. */
  target: Element;
  /** What carries the classes. */
  hosts: HTMLElement[];
  /** The parts whose transitionend ends the group. */
  last: HTMLElement[];
  wait: string;
  go: string;
  state: "rest" | "waiting" | "playing";
  backstop: number;
};

const ms = (v: string) => v.split(",").map((x) => (x.trim().endsWith("ms") ? parseFloat(x) : parseFloat(x) * 1000) || 0);

/** The latest any part of a group finishes, from its computed transitions (for the backstop only). */
function endOf(hosts: HTMLElement[]) {
  let end = 0;
  for (const h of hosts)
    for (const n of [h, ...Array.from(h.querySelectorAll<HTMLElement>("[data-pe], [data-m]"))]) {
      const cs = getComputedStyle(n);
      const d = ms(cs.transitionDuration);
      const l = ms(cs.transitionDelay);
      d.forEach((v, i) => (end = Math.max(end, v + (l[i % l.length] || 0))));
    }
  return end;
}

/**
 * While the question or either card is on screen at all, the page carries data-pr-quiet and the phone's
 * sticky bar is gone (pricing.css). An IntersectionObserver, so it holds through layout shifts above the
 * section that move it with no scroll event.
 */
function useStickyClear(id: string) {
  useEffect(() => {
    const sec = document.getElementById(id);
    const root = sec?.closest<HTMLElement>(".ss");
    if (!sec || !root || typeof IntersectionObserver === "undefined") return;
    const zones = Array.from(sec.querySelectorAll(".pr-ask, .plan"));
    const seen = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) seen.add(e.target);
        else seen.delete(e.target);
      }
      root.toggleAttribute("data-pr-quiet", seen.size > 0);
    });
    zones.forEach((z) => io.observe(z));
    return () => {
      io.disconnect();
      root.removeAttribute("data-pr-quiet");
    };
  }, [id]);
}

export function PricingEnter({ id = "pricing" }: { id?: string }) {
  useStickyClear(id);
  useEffect(() => {
    const target = document.getElementById(id);
    if (!target) return;
    return whenNear(target, function setup() {
      const sec = document.getElementById(id);
      if (!sec) return;
      const m = readMotion();
      setSlow(sec, m.slow);
      const groups: Group[] = [];
      const mark = () => {
        const states = groups.map((g) => g.state);
        sec.setAttribute("data-scene", states.includes("playing") ? "playing" : states.includes("waiting") ? "waiting" : "rest");
      };
      if (m.rest || m.reduced) {
        mark();
        return;
      }

      const head = sec.querySelector<HTMLElement>(".pr-head");
      const ask = sec.querySelector<HTMLElement>(".pr-ask");
      const plans = sec.querySelector<HTMLElement>(".plans");
      const cards = Array.from(sec.querySelectorAll<HTMLElement>(".plan"));
      if (!head || !plans || !cards.length) return;
      const ctas = (list: HTMLElement[]) =>
        list.map((c) => c.querySelector<HTMLElement>('[data-pe="cta"]')).filter((n): n is HTMLElement => !!n);
      const mk = (target: Element, hosts: HTMLElement[], last: HTMLElement[], wait: string, go: string): Group => ({
        target,
        hosts,
        last,
        wait,
        go,
        state: "rest",
        backstop: 0,
      });
      groups.push(mk(sec, [head], ask ? [ask] : [], "m-entering", "m-landing"));
      if (window.matchMedia(PHONE).matches) for (const c of cards) groups.push(mk(c, [c], ctas([c]), "pe-wait", "pe-go"));
      else groups.push(mk(plans, cards, ctas(cards), "pe-wait", "pe-go"));

      const still = (g: Group, fn: () => void) => {
        for (const h of g.hosts) h.classList.add("pe-still");
        fn();
        void sec.offsetWidth;
        for (const h of g.hosts) h.classList.remove("pe-still");
      };
      const toRest = (g: Group) => {
        window.clearTimeout(g.backstop);
        g.backstop = 0;
        if (g.state !== "rest") still(g, () => g.hosts.forEach((h) => h.classList.remove(g.wait, g.go)));
        g.state = "rest";
        mark();
      };
      const land = (g: Group) => {
        if (g.state !== "waiting") return;
        g.state = "playing";
        for (const h of g.hosts) h.classList.add(g.go);
        void sec.offsetWidth; // the waiting values are now the starting values
        for (const h of g.hosts) h.classList.remove(g.wait);
        // The entrance ends when the last part has landed.
        let left = g.last.length;
        const done = (e: TransitionEvent) => {
          if (e.propertyName !== "opacity" || !g.last.includes(e.target as HTMLElement)) return;
          (e.target as HTMLElement).removeEventListener("transitionend", done);
          left -= 1;
          if (left <= 0 && g.state === "playing") {
            for (const h of g.hosts) h.classList.remove(g.go);
            window.clearTimeout(g.backstop);
            g.state = "rest";
            mark();
          }
        };
        for (const n of g.last) n.addEventListener("transitionend", done);
        g.backstop = window.setTimeout(() => toRest(g), endOf(g.hosts) + 1500);
        mark();
      };

      // Prime only what is out of view now; what the visitor can already see stays as it is.
      const pending = groups.filter(g => {
        const r = g.target.getBoundingClientRect();
        return r.top >= window.innerHeight || r.bottom <= 0;
      });
      for (const g of pending) {
        for (const h of g.hosts) h.classList.add("pe-still", g.wait);
        g.state = "waiting";
      }
      if (pending.length) void sec.offsetWidth;
      for (const g of pending) for (const h of g.hosts) h.classList.remove("pe-still");
      mark();

      const observers = groups.map((g) => {
        const io = new IntersectionObserver(
          (entries) => {
            for (const e of entries) {
              if (e.isIntersecting) land(g);
              else if (g.state === "playing") toRest(g);
            }
          },
          { rootMargin: g.target === sec ? HEAD_MARGIN : CARD_MARGIN, threshold: 0 },
        );
        io.observe(g.target);
        return io;
      });
      // The keyboard never waits for an entrance.
      const onFocus = () => groups.forEach(toRest);
      sec.addEventListener("focusin", onFocus);
      return () => {
        observers.forEach((io) => io.disconnect());
        sec.removeEventListener("focusin", onFocus);
        groups.forEach((g) => window.clearTimeout(g.backstop));
      };
    });
  }, [id]);
  return null;
}
