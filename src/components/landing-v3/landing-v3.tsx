// @ts-nocheck
// Generated from the Design canvas (landing/project/Main.dc.html) by port.py. Edit the canvas source and re-run the port.
"use client";

import React from "react";
import { joinWaitlistAction } from "@/lib/waitlist-form/actions";
import { initialWaitlistFormState } from "@/lib/waitlist-form/types";
import "./landing-v3-palette.css";
import "./landing-v3.css";
// Hand-placed, not from the canvas port: the weddings page. Keep this import when re-porting.
import "./landing-weddings.css";
// Hand-placed, not from the canvas port: the deck scenes. Keep these imports, and their elements below, when re-porting.
// The scenes below the first screen are split out with next/dynamic (round 3, PR 2): the server still sends each
// one's picture, and each sets its film up only when it comes within a screen of the viewport (film/use-film.ts).
import dynamic from "next/dynamic";
import { PricingEnter } from "./scenes/pricing-enter";
// Hand-placed: the hero's wordmark, drawn in, and the headline typed under it. Keep this import, and <HeroWordmark> around the hero's paragraph and form, when re-porting.
import { BOARD_AT, HeroWordmark } from "./scenes/hero-wordmark";
// Hand-placed: the board's film (the hero's messages become the sample board, and someone works it to Done), with
// its line above and the film bar under it. Keep this import, and <BoardFilm /> in .hero-board, when re-porting.
import { BoardFilm } from "./scenes/board-film";
// Hand-placed: the header's island and the ground it floats over. Keep this import, and <HeaderGround /> in the header, when re-porting.
import { HeaderGround } from "./scenes/site-header";
// Hand-placed: the film kit's quiet sticky bar (film/use-quiet-sticky.ts). Keep this import, <QuietSticky> before the
// sticky bar, and the quiet state below, when re-porting.
import { QuietSticky } from "./film/use-quiet-sticky";
// Hand-placed: the visitor's own square, found in the venue map and carried to the waitlist (scenes/area.ts,
// landing-review/build/06-venue-map.md and 08-waitlist.md). Keep these imports, and the area state below, when re-porting.
import { getArea, setArea, subscribeArea } from "./scenes/area";
import { FindSquare } from "./scenes/find-your-square";
// Hand-placed: the launch date, written once (sample-wedding.ts).
import { LAUNCH } from "./sample-wedding";
// Hand-placed: photographs and off-screen stages are got ready once the opening is over. Keep this import, and its call in componentDidMount, when re-porting.
import { prepareWhenIdle } from "./motion/prepare";
// Hand-placed (round 3, PR 2): the scenes below the first screen, split out (see the note at their imports above).
// Every scene is memoised. This component renders again for each key typed in a form, and as the bar at the foot of the
// screen comes, goes or turns quiet, which is just as a film scrolls in or out. The scenes take nothing from it that
// changes then, so they sit those out: without this each one drew all five films again. Give them stable props only.
const GiftHandover = React.memo(dynamic(() => import("./scenes/gift/gift-handover").then((m) => m.GiftHandover), { ssr: true }));
// Hand-placed: the couple's three tools, drawn for the page, under the hero (scenes/wedding-tools/). Keep when re-porting.
const WeddingTools = React.memo(dynamic(() => import("./scenes/wedding-tools/wedding-tools").then((m) => m.WeddingTools), { ssr: true }));
// Hand-placed: how venues pay, and the guest Timeline drawn in the page (landing-review/build/05-timeline.md). Keep when re-porting.
const GuestTimeline = React.memo(dynamic(() => import("./scenes/timeline/guest-timeline").then((m) => m.GuestTimeline), { ssr: true }));
const VenueMap = React.memo(dynamic(() => import("./scenes/venue-map").then((m) => m.VenueMap), { ssr: true }));
const WaitlistMap = React.memo(dynamic(() => import("./scenes/waitlist-map").then((m) => m.WaitlistMap), { ssr: true }));
const HeroBoard = React.memo(BoardFilm);
const Pricing = React.memo(PricingEnter);
const Ground = React.memo(HeaderGround);

// Hand-placed: what the page asks for once it is open (scenes/launch-cta.tsx). Keep this import, and the `open` branches below, when re-porting.
import { CloseSignUp, HeaderSignUp, HeroSignUp, SIGN_IN_URL, SIGN_UP_LABEL, SIGN_UP_URL, VENUE_LABEL, venueMail } from "./scenes/launch-cta";
// Hand-placed: the split scenes' styles, with the page's own and not with each scene's script, so they all travel in the
// page itself (next.config.ts, inlineCss) and nothing waits for a second request. Keep them last, in this order, when re-porting.
import "./scenes/wedding-tools/wedding-tools.css";
import "./scenes/gift/gift-card.css";
import "./scenes/gift/gift-handover.css";
import "./scenes/timeline/guest-timeline.css";
import "./scenes/tile-map.css";
import "./scenes/venue-map.css";
import "./scenes/waitlist.css";

const USE_CASE = { Venue: "venues", "Something else": "other" };
// What each choice reads as on the page. The stored values above are unchanged.
const RUN_LABEL = { Venue: "A wedding venue", "Something else": "Something else" };

const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const EASE_IO = 'cubic-bezier(0.77, 0, 0.175, 1)';
// Hand-placed, not from the canvas port: the waitlist's messages and timings.
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const WL_FAULT = 'We could not add you just now. Try again in a moment, or write to hello@signalstudio.ie.';
const WL_OFFLINE = 'You appear to be offline. Check your connection, then try again.';
const WL_SLOW = 'That is taking longer than it should. Check your connection and try again, or write to hello@signalstudio.ie.';
const WL_WAIT = 12000;

class LandingV3 extends React.Component<any, any> {
  constructor(props) {
    super(props);
    this.state = {
      run: null, flashRun: false,
      email: '', wl: 'idle', wlKind: null, wlMsg: '', wlFrom: 'close',
      sticky: false, quiet: false, vp: false, vpWide: false,
      area: null, areaEdit: false
    };
    this.timers = [];
    this.root = null;
    this.played = {};
    this.setRoot = (el) => { if (el) this.root = el; };
    // Hand-placed: the sticky bar goes quiet while a film stage, the pricing cards or the waitlist form is in view.
    this.onQuiet = (q) => { if (q !== this.state.quiet) this.setState({ quiet: q }); };
    // One function for good, so the venue map it is handed to need not draw again (see the scenes above).
    this.venueCta = () => { this.setState({ run: 'Venue', flashRun: true }); this.later(() => this.setState({ flashRun: false }), 1400); };
    this.state.theme = null;
  }

  later(fn, ms) { const t = setTimeout(fn, ms); this.timers.push(t); return t; }
  slowness() { try { const n = Number(new URLSearchParams(window.location.search).get('slow')); return n >= 1 && n <= 20 ? n : 1; } catch (e) { return 1; } }
  reduced() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  $(sel) { const r = this.root || document; return r.querySelector(sel); }
  $$(sel) { const r = this.root || document; return Array.prototype.slice.call(r.querySelectorAll(sel)); }
  // one animation, skipped entirely when motion is off
  anim(el, kf, opt) {
    if (!el || !el.animate || this.reduced()) return null;
    return el.animate(kf, Object.assign({ easing: EASE_OUT, fill: 'backwards' }, opt));
  }
  // run fn once el is at least `ratio` in view
  whenSeen(el, ratio, fn) {
    if (!el || typeof IntersectionObserver === 'undefined') { fn(); return; }
    const io = new IntersectionObserver((en) => { en.forEach((e) => { if (e.intersectionRatio >= ratio) { io.disconnect(); fn(); } }); }, { threshold: [ratio] });
    io.observe(el); (this.ios = this.ios || []).push(io);
  }
  componentDidMount() {
    this.adoptEarlyInput();
    // Hand-placed: the chosen area (scenes/area.ts), read after hydration so the server's markup holds.
    this.setState({ area: getArea() });
    this.unArea = subscribeArea((a) => this.setState({ area: a }));
    try {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const q = new URLSearchParams(window.location.search).get('theme');
      const forced = q === 'light' || q === 'dark' ? q : null;
      const pick = () => this.setState({ theme: forced || (mq.matches ? 'dark' : 'light') });
      if (forced) document.documentElement.setAttribute('data-home-theme', forced);
      pick(); mq.addEventListener('change', pick); this.mq = () => mq.removeEventListener('change', pick);
    } catch (e) {}
    // tests and tooling wait on this: the page has hydrated and its runtime is live,
    // once the hero's entrance has finished, so nothing measured is mid-fade
    if (this.root) {
      const root = this.root;
      const anims = Array.from(root.querySelectorAll('.hero .rise')).flatMap((el) => (el.getAnimations ? el.getAnimations() : []));
      // and once the chosen theme has settled: a forced theme lands here and its colours ease in, one
      // element after another down the page (a frame each under reduced motion), so wait until nothing
      // is still easing, a second and a half at most
      const easing = () => (typeof CSSTransition === 'function' && root.getAnimations ? root.getAnimations({ subtree: true }).filter((a) => a instanceof CSSTransition) : []);
      const settle = (n) => new Promise((r) => requestAnimationFrame(r)).then(() => {
        const left = easing();
        return left.length && n > 0 ? Promise.allSettled(left.map((a) => a.finished)).then(() => settle(n - 1)) : undefined;
      });
      Promise.allSettled(anims.map((a) => a.finished))
        .then(() => Promise.race([settle(40), new Promise((r) => setTimeout(r, 1500))]))
        .then(() => root.setAttribute('data-ready', ''));
    }
    const root = this.root || document.querySelector('.ss');
    if (!root) return;
    this.root = root;
    root.setAttribute('data-motion', '');
    this.unPrepare = prepareWhenIdle(root);
    // In-page links all arrive the same way: a short trip glides, a long one jumps most of the way
    // and glides the last stretch. Focus follows, so keyboard and screen-reader users land too.
    this.onAnchor = (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || !root.contains(a) || e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const id = a.getAttribute('href').slice(1);
      // "#top" is the page root itself, which a search inside the root cannot find
      const target = id && (root.id === id ? root : root.querySelector('#' + CSS.escape(id)));
      if (!target) return;
      e.preventDefault();
      const menu = a.closest('.nav-menu');
      if (menu) menu.open = false;
      const y = this.landingY(target);
      const far = Math.abs(y - window.scrollY) > window.innerHeight * 1.5;
      if (this.reduced()) window.scrollTo({ top: y, behavior: 'instant' });
      else {
        if (far) window.scrollTo({ top: y + (y > window.scrollY ? -120 : 120), behavior: 'instant' });
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
      if (history.pushState) history.pushState(null, '', '#' + id);
      // Focus goes where the visitor will act or read next: the email field for the waitlist,
      // the home link for the top of the page, otherwise the section's own heading.
      const lab = target.getAttribute('aria-labelledby');
      const to = (id === 'waitlist' && (root.querySelector('#wl-email') || root.querySelector('#close-done')))
        || (id === 'top' && root.querySelector(':scope > header .mark'))
        || (lab && root.querySelector('#' + CSS.escape(lab.split(' ')[0])))
        || target;
      if (!to.matches('a,button,input,[tabindex]')) to.setAttribute('tabindex', '-1');
      to.focus({ preventScroll: true });
    };
    root.addEventListener('click', this.onAnchor);
    // A link straight to a section lands the same way a click does. Only when the browser has just
    // put the section at the top: a restored scroll position is left alone.
    try {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      const at = hash && root.querySelector('#' + CSS.escape(hash));
      if (at) {
        const off = at.getBoundingClientRect().top - (parseFloat(getComputedStyle(at).scrollMarginTop) || 0);
        if (Math.abs(off) < 8) window.scrollTo({ top: this.landingY(at), behavior: 'instant' });
      }
    } catch (e) {}
    // The small-screen menu is a native disclosure. Script only adds the ways out: Escape, and a press elsewhere.
    const menu = root.querySelector('.nav-menu');
    if (menu) {
      this.onMenuKey = (e) => {
        if (e.key !== 'Escape' || !menu.open) return;
        menu.open = false;
        const s = menu.querySelector('summary'); if (s) s.focus();
      };
      this.onMenuOut = (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; };
      document.addEventListener('keydown', this.onMenuKey);
      document.addEventListener('pointerdown', this.onMenuOut);
    }
    // chips fill from where you pressed them
    this.onPress = (e) => {
      const c = e.target.closest && e.target.closest('.chip');
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty('--px', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      c.style.setProperty('--py', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    };
    root.addEventListener('pointerdown', this.onPress);
    // A section waiting to be scrolled into view holds controls Tab would skip; the keyboard reveals them ahead of itself.
    this.onKeyNav = (e) => { if (e.key === 'Tab') this.kbd = true; };
    this.onPointerNav = () => { this.kbd = false; };
    this.onFocusIn = (e) => {
      if (!this.kbd) return;
      const t = e.target;
      // a section waiting to be scrolled into view holds hidden controls Tab would skip: reveal the next one ahead of the keyboard
      if (this.fireReveal && t && t.nodeType === 1) {
        const next = Array.from(root.querySelectorAll('[data-reveal]:not([data-in])')).find((s) => s.contains(t) || (t.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING));
        if (next) this.fireReveal(next);
      }
    };
    document.addEventListener('keydown', this.onKeyNav, true);
    document.addEventListener('pointerdown', this.onPointerNav, true);
    root.addEventListener('focusin', this.onFocusIn);
    this.setupNav(root);
    try {
      const wide = window.matchMedia('(min-width: 761px)');
      const set = () => this.setState({ vpWide: wide.matches });
      set(); wide.addEventListener('change', set); this.mqWide = () => wide.removeEventListener('change', set);
    } catch (e) {}
    const els = root.querySelectorAll('[data-reveal]');
    const fire = (el) => {
      if (el.hasAttribute('data-in')) return;
      el.setAttribute('data-in', '');
      this.onReveal(el.getAttribute('data-reveal'));
    };
    this.fireReveal = fire;
    if (typeof IntersectionObserver === 'undefined') { els.forEach(fire); return; }
    this.io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { fire(e.target); this.io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -15% 0px', threshold: 0 });
    els.forEach((el) => this.io.observe(el));
    // phone sticky bar: after the hero, until the waitlist
    const hero = root.querySelector('.hero'), wl = root.querySelector('#waitlist');
    if (hero && wl) {
      this.seen = { hero: true, wl: false };
      this.stickyIo = new IntersectionObserver((en) => {
        en.forEach((e) => { if (e.target === hero) this.seen.hero = e.isIntersecting; else this.seen.wl = e.isIntersecting; });
        const on = !this.seen.hero && !this.seen.wl;
        if (on !== this.state.sticky) this.setState({ sticky: on });
      }, { threshold: 0 });
      this.stickyIo.observe(hero); this.stickyIo.observe(wl);
    }
  }

  // The boot script in landing-page.tsx holds a sign-up made before this component was live.
  // Take the address that was typed, then send the form that was pressed.
  adoptEarlyInput() {
    let boot = null;
    try { boot = window.__ssBoot || null; } catch (e) {}
    const root = this.root;
    const typed = ((boot && boot.email) || ['#hero-email', '#wl-email'].map((sel) => { const el = root && root.querySelector(sel); return el ? el.value : ''; }).find(Boolean) || '').trim();
    const from = boot && (boot.from === 'hero' || boot.from === 'close') ? boot.from : null;
    if (boot) { boot.ready = true; boot.from = ''; }
    if (root) root.querySelectorAll('form[data-wait]').forEach((f) => f.removeAttribute('data-wait'));
    if (!typed && !from) return;
    this.setState({ email: typed }, () => { if (from) this.submitFrom(from); });
  }

  componentWillUnmount() {
    if (this.mq) this.mq();
    if (this.mqWide) this.mqWide();
    if (this.unArea) this.unArea();
    if (this.unPrepare) this.unPrepare();
    document.documentElement.removeAttribute('data-home-theme');
    if (this.root && this.onPress) this.root.removeEventListener('pointerdown', this.onPress);
    if (this.root && this.onFocusIn) this.root.removeEventListener('focusin', this.onFocusIn);
    if (this.onKeyNav) document.removeEventListener('keydown', this.onKeyNav, true);
    if (this.onPointerNav) document.removeEventListener('pointerdown', this.onPointerNav, true);
    if (this.onScroll) window.removeEventListener('scroll', this.onScroll);
    if (this.onResize) window.removeEventListener('resize', this.onResize);
    if (this.root && this.onAnchor) this.root.removeEventListener('click', this.onAnchor);
    if (this.onMenuKey) document.removeEventListener('keydown', this.onMenuKey);
    if (this.onMenuOut) document.removeEventListener('pointerdown', this.onMenuOut);
    this.timers.forEach(clearTimeout);
    [this.io, this.stickyIo].concat(this.ios || []).forEach((o) => { if (o) o.disconnect(); });
  }

  // Where an in-page link lands: the section's content just under the header, not its top padding.
  landingY(target) {
    const root = this.root || document;
    const header = root.querySelector(':scope > header');
    const clear = (header ? header.offsetHeight : 0) + 24;
    const cs = getComputedStyle(target);
    const top = target.getBoundingClientRect().top + window.scrollY;
    const y = Math.max(top - (parseFloat(cs.scrollMarginTop) || 0), top + (parseFloat(cs.paddingTop) || 0) - clear);
    return Math.max(0, Math.round(y));
  }

  setupNav(root) {
    const header = root.querySelector(':scope > header'), hero = root.querySelector('.hero');
    if (!header || !hero) return;
    const menu = header.querySelector('.nav-menu');
    const wlCol = root.querySelector('#waitlist .cl-form');
    let lastY = window.scrollY, raf = 0;
    // The header is always there and always backed. "top" only drops its hairline. On a phone it
    // steps aside on the way down and returns on the way up; wider screens keep it pinned.
    const update = () => {
      raf = 0;
      const y = window.scrollY, was = root.getAttribute('data-nav');
      let state = 'shown';
      if (y <= 8) state = 'top';
      else if (window.innerWidth <= 760 && !(menu && menu.open) && y > 96) {
        state = y > lastY + 4 ? 'hidden' : (y < lastY - 4 ? 'shown' : (was === 'hidden' ? 'hidden' : 'shown'));
      }
      if (was !== state) root.setAttribute('data-nav', state);
      // Hand-placed (eval run 1, the nav pill rule): the island never covers the waitlist's heading, form or
      // hint. While that column runs under the header's band, data-wl-under steps the island aside (scenes/waitlist.css).
      if (wlCol) { const r = wlCol.getBoundingClientRect(), hh = header.offsetHeight; const under = r.top < hh - 4 && r.bottom > hh; if (under !== root.hasAttribute('data-wl-under')) root.toggleAttribute('data-wl-under', under); }
      if (state === 'top' && this.navSec) { this.navSec = null; this.placeNav && this.placeNav(null); }
      lastY = y;
    };
    this.onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener('scroll', this.onScroll, { passive: true });
    // once now, so a link straight to a section, or a reload part-way down, starts in the right state
    update();
    // the section you are reading lights its link; one pill glides between them
    const links = Array.prototype.slice.call(root.querySelectorAll('.nav-links a[href^="#"]'));
    const all = links.concat(Array.prototype.slice.call(root.querySelectorAll('.nav-menu a[href^="#"]')));
    const dot = root.querySelector('.nav-pill');
    const place = (id) => {
      all.forEach((a) => { if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
      const a = links.find((l) => l.getAttribute('href') === '#' + id);
      if (!dot) return;
      if (!a) { dot.style.opacity = '0'; return; }
      const box = a.parentElement.getBoundingClientRect(), r = a.getBoundingClientRect();
      dot.style.opacity = '1';
      dot.style.width = `${r.width.toFixed(1)}px`;
      dot.style.transform = `translateX(${(r.left - box.left).toFixed(1)}px)`;
    };
    this.placeNav = place;
    this.onResize = () => { if (this.navSec) place(this.navSec); update(); };
    window.addEventListener('resize', this.onResize);
    if (typeof IntersectionObserver === 'undefined') return;
    // the waitlist has no link in the nav: while it is being read nothing is lit, rather than the section before it
    const secs = links.map((a) => root.querySelector(a.getAttribute('href'))).concat([root.querySelector('#waitlist')]).filter(Boolean);
    const io = new IntersectionObserver((en) => {
      en.forEach((e) => { if (e.isIntersecting) { const id = e.target.id === 'waitlist' ? null : e.target.id; this.navSec = id; place(id); } });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    secs.forEach((s) => io.observe(s));
    (this.ios = this.ios || []).push(io);
    // Hand-placed: while the waitlist is on screen the header's button goes quiet, so there is one primary (scenes/waitlist.css).
    const wlSec = root.querySelector('#waitlist');
    if (wlSec) {
      const wio = new IntersectionObserver((en) => { en.forEach((e) => root.toggleAttribute('data-at-wl', e.isIntersecting)); }, { rootMargin: '-30% 0px -30% 0px', threshold: 0 });
      wio.observe(wlSec); this.ios.push(wio);
    }
    // over the ink scenes and the Venues card the phone's sticky button turns light: scenes/site-header.tsx
  }

  // ---------- the waitlist card settles to its new height ----------
  getSnapshotBeforeUpdate(prevProps, prevState) {
    const snap = {};
    const s = this.state;
    if (prevState.wl !== s.wl && s.wl === 'done') { const col = this.$('.cl-form'); if (col) snap.clH = col.getBoundingClientRect().height; }
    return snap;
  }
  componentDidUpdate(prevProps, prevState, snap) {
    if (!snap) return;
    if (snap.clH != null) {
      const col = this.$('.cl-form');
      if (col) { const h = col.getBoundingClientRect().height; if (Math.abs(h - snap.clH) > 1) this.anim(col, [{ height: snap.clH + 'px', overflow: 'clip' }, { height: h + 'px', overflow: 'clip' }], { duration: 320, easing: EASE_IO, fill: 'none' }); }
      // you are on the signal now: the nav mark pings once. Not for the close form, where the map answers instead.
      if (this.state.wlFrom === 'hero') this.anim(this.$('.nav .mark .lv'), [{ boxShadow: '0 0 0 0 color-mix(in srgb, var(--accent) 55%, transparent)' }, { boxShadow: '0 0 0 10px color-mix(in srgb, var(--accent) 0%, transparent)' }], { duration: 640, delay: 300, fill: 'none' });
    }
  }

  onReveal(name) {
    if (this.played[name]) return;
    this.played[name] = true;
    if (name === 'venues') this.later(() => this.setState({ vp: true }), this.reduced() ? 0 : 640);
  }

  // ---------- waitlist: one state, two forms ----------
  // Every failure lands the same way: the message is the field's description, and focus goes to the field.
  // Hand-placed (landing-review/build/08-waitlist.md, review fix 8): at submit the close's column holds its
  // measured height; 600ms after the confirmation has settled it eases to its own height. A failure lets go at once.
  lockClose() {
    const col = this.$('.cl-form');
    if (!col) return;
    clearTimeout(this.lockT);
    if (this.lockA) { this.lockA.cancel(); this.lockA = null; }
    // the grid centres the column: pin its top where it is now, so a shorter confirmation shrinks from the bottom only
    const grid = col.parentElement;
    const top = grid ? col.getBoundingClientRect().top - grid.getBoundingClientRect().top - (parseFloat(getComputedStyle(grid).paddingTop) || 0) : 0;
    col.style.alignSelf = 'start';
    col.style.marginTop = Math.max(0, Math.round(top)) + 'px';
    col.style.minHeight = col.getBoundingClientRect().height + 'px';
  }
  // Hand-placed (eval run 3): on a tall screen the grid centres the close's column on the map, so the venue field
  // opening would lift the heading. Before the answer changes, pin the column's top where it is; it then grows down.
  pinCloseTop() {
    const col = this.$('.cl-form');
    const grid = col && col.parentElement;
    if (!col || !grid || col.style.alignSelf) return;
    const g = getComputedStyle(grid);
    if (g.alignItems !== 'center') return;
    const top = col.getBoundingClientRect().top - grid.getBoundingClientRect().top - (parseFloat(g.paddingTop) || 0);
    col.style.alignSelf = 'start';
    col.style.marginTop = Math.max(0, Math.round(top)) + 'px';
    // a new window size centres it afresh
    window.addEventListener('resize', () => { if (!col.style.minHeight) { col.style.alignSelf = ''; col.style.marginTop = ''; } }, { once: true });
  }
  unpinClose() {
    const col = this.$('.cl-form');
    if (!col) return;
    clearTimeout(this.lockT);
    if (this.lockA) { this.lockA.cancel(); this.lockA = null; }
    col.style.minHeight = ''; col.style.alignSelf = ''; col.style.marginTop = '';
  }
  releaseClose(later) {
    const col = this.$('.cl-form');
    if (!col) return;
    clearTimeout(this.lockT);
    const go = () => {
      const from = col.getBoundingClientRect().height;
      col.style.minHeight = '';
      const to = col.getBoundingClientRect().height;
      if (to < from - 1 && !this.reduced() && col.animate) this.lockA = col.animate([{ minHeight: from + 'px' }, { minHeight: to + 'px' }], { duration: 480, easing: 'cubic-bezier(0.33, 0, 0.2, 1)' });
    };
    if (later) this.lockT = this.later(go, later); else go();
  }
  wlFail(from, msg, kind) {
    if (from === 'close') this.unpinClose();
    this.setState({ wl: 'error', wlKind: kind, wlFrom: from, wlMsg: msg });
    this.later(() => {
      const el = this.$(from === 'hero' ? '#hero-email' : '#wl-email');
      if (!el) return;
      el.focus();
      // tell them again on every failed try, not only the first
      if (kind === 'invalid' && !this.reduced() && el.animate) el.animate([{ transform: 'none' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: 240, easing: EASE_OUT });
    }, 20);
  }
  submitFrom(from, e) {
    if (e && e.preventDefault) e.preventDefault();
    if (this.state.wl === 'busy') return;
    const v = (this.state.email || '').trim();
    if (!EMAIL_OK.test(v)) { this.wlFail(from, v ? 'That email looks incomplete. Check it and try again.' : 'Enter your email address to join.', 'invalid'); return; }
    this.setState({ wl: 'busy', wlKind: null, wlMsg: 'Adding you to the list.', wlFrom: from });
    // Hand-placed: the close's column keeps its height through the join, so nothing beside it lurches (lockClose).
    if (from === 'close') this.lockClose();
    const run = this.state.run;
    // the trap field: people never see it, so a value means a script filled it. A browser that
    // autofilled it by itself is not a script, so that value is not sent.
    const trap = this.$((from === 'hero' ? '.hero-form' : '.wl-form') + ' input[name=company]');
    let auto = false;
    try { auto = !!trap && (trap.matches(':autofill') || trap.matches(':-webkit-autofill')); } catch (err) {}
    const fd = new FormData();
    fd.set('email', v); fd.set('source', from === 'hero' ? 'home_hero' : 'home_close'); fd.set('campaign', 'pre_access_waitlist');
    fd.set('audience', run ? run.toLowerCase() : ''); fd.set('useCase', USE_CASE[run] || ''); fd.set('artifact', from === 'hero' ? 'hero_form' : 'close_form');
    fd.set('touch', 'site'); fd.set('path', '/'); fd.set('company', trap && !auto ? trap.value || '' : '');
    const seq = (this.wlSeq = (this.wlSeq || 0) + 1);
    let slow = false;
    const done = () => {
      this.setState({ wl: 'done', wlKind: null, wlMsg: '', email: v });
      // the confirmation settles by about 700ms; the column lets go 600ms after that
      if (from === 'close') this.releaseClose(this.reduced() ? 0 : 1300 * this.slowness());
      this.later(() => { const el = this.$(from === 'hero' ? '#hero-done' : '#close-done'); if (el) el.focus({ preventScroll: true }); }, 40);
    };
    // a request that never answers is a failure the visitor can act on, not a spinner
    const timer = this.later(() => { if (seq !== this.wlSeq || this.state.wl !== 'busy') return; slow = true; this.wlFail(from, WL_SLOW, 'fault'); }, WL_WAIT);
    let call;
    try { call = joinWaitlistAction(initialWaitlistFormState, fd); } catch (err) { call = Promise.reject(err); }
    call.then((res) => {
      clearTimeout(timer);
      if (seq !== this.wlSeq) return;
      if (res && res.status === 'success') {
        // an answer that arrives after the wait still counts, unless they have moved on
        if (!slow || (this.state.wl === 'error' && (this.state.email || '').trim() === v)) done();
        return;
      }
      if (slow) return;
      const m = res && res.message;
      // the server names one thing the visitor can fix, the address; anything else is a fault on our side, said in one wording
      if (m === 'Enter a real email address.') this.wlFail(from, 'That email looks incomplete. Check it and try again.', 'invalid');
      else this.wlFail(from, WL_FAULT, 'fault');
    }, () => {
      clearTimeout(timer);
      if (seq !== this.wlSeq || slow) return;
      let offline = false;
      try { offline = navigator.onLine === false; } catch (err) {}
      this.wlFail(from, offline ? WL_OFFLINE : WL_FAULT, 'fault');
    });
  }
  renderWaitlist() {
    const { email, wl, wlMsg, wlFrom, wlKind } = this.state;
    const busy = wl === 'busy', err = wl === 'error', bad = err && wlKind === 'invalid';
    const mine = (f) => wlFrom === f;
    return {
      email: email, showForm: wl !== 'done', done: wl === 'done', busy: busy ? 'true' : 'false',
      // only a wrong address marks the field invalid; a fault on our side or the line is not the field's error
      invalid: bad && mine('close') ? 'true' : 'false', invalidHero: bad && mine('hero') ? 'true' : 'false',
      btnLabel: busy && mine('close') ? 'Joining' : 'Join the waitlist', btnCls: busy && mine('close') ? 'is-busy' : '',
      btnLabelHero: busy && mine('hero') ? 'Joining' : 'Join the waitlist', btnClsHero: busy && mine('hero') ? 'is-busy' : '',
      msg: mine('close') ? wlMsg : '', msgCls: err && mine('close') ? 'is-error' : '',
      msgHero: mine('hero') ? wlMsg : '', msgClsHero: err && mine('hero') ? 'is-error' : '',
      onEmail: (e) => this.setState({ email: e && e.target ? e.target.value : '', wl: err ? 'idle' : wl, wlKind: err ? null : wlKind, wlMsg: err ? '' : wlMsg }),
      submit: (e) => this.submitFrom('close', e),
      submitHero: (e) => this.submitFrom('hero', e),
      reset: () => { this.unpinClose(); this.setState({ wl: 'idle', wlKind: null, email: '', wlMsg: '', wlFrom: 'close' }); this.later(() => { const el = this.$('#wl-email'); if (el) el.focus(); }, 40); }
    };
  }

  renderVals() {
    const labels = ['Venue', 'Something else'];
    const run = this.state.run;
    const sticky = this.state.sticky && this.state.wl !== 'done';
    return {
      themeClass: this.state.theme || '',
      setRoot: this.setRoot,
      wl: this.renderWaitlist(),
      vpCls: this.state.vp ? 'on' : '',
      // the band's rows show themselves on the phone beside them. Where that phone is drawn they take focus, so the keyboard and a tap reach what a pointer does
      vpTab: this.state.vpWide ? 0 : undefined,
      vpPick: (e) => { if (this.state.vpWide && e.currentTarget.focus) e.currentTarget.focus({ preventScroll: true }); },
      // a row pressed with a mouse lets go when the mouse leaves, so two rows never show at once. A tap keeps its row until the next tap.
      vpLeave: (e) => { const el = e.currentTarget; try { if (e.pointerType === 'mouse' && document.activeElement === el && !el.matches(':focus-visible')) el.blur(); } catch (err) {} },
      // the answer to "What do you run?" points at the plan that fits
      hiOrg: run === 'Venue' ? 'is-hi' : '',
      hiPro: run && run !== 'Venue' ? 'is-hi' : '',
      venueCta: this.venueCta,
      // Hand-placed: quiet keeps the bar's place but fades it and takes it out of the tab order (film/quiet-sticky.css).
      stickyCls: sticky ? (this.state.quiet ? 'on is-quiet' : 'on') : '', stickyHidden: sticky && !this.state.quiet ? 'false' : 'true', stickyTab: sticky && !this.state.quiet ? '0' : '-1',
      onQuiet: this.onQuiet,
      // Hand-placed: the visitor's area (scenes/area.ts). The waitlist endpoint takes no area: it stays on the page.
      area: this.state.area, areaEdit: this.state.areaEdit,
      isVenue: run === 'Venue',
      joinedClose: this.state.wl === 'done',
      areaChange: () => this.setState({ areaEdit: true }),
      areaChoose: (n) => { setArea(n); this.setState({ areaEdit: false }); },
      // Hand-placed: pricing asks the same question. Its answer lights the plan that fits (data-run on .plans).
      prRun: run === 'Venue' ? 'venue' : run ? 'else' : undefined,
      // Hand-placed: two toggle buttons in a labelled group, here and in the waitlist form. One state: answering
      // either answers both. The answer is optional, so pressing the pressed one again takes it back.
      runs: labels.map((l) => ({
        label: RUN_LABEL[l] || l, cls: this.state.flashRun && l === 'Venue' ? 'flash' : '',
        pressed: run === l ? 'true' : 'false',
        pick: () => { this.pinCloseTop(); this.setState({ run: run === l ? null : l }); }
      }))
    };
  }

  render() {
    const v = this.renderVals();
    const open = this.props.open === true;
    const facts = (
<div className="wl-foot">
<ul className="wl-facts" aria-label="About Signal Studio" data-m="" style={{'--d': '220ms'}}>
<li>Workspace data stored in the EU</li>
<li>No advertising trackers</li>
<li>Your work is never used to train a model</li>
</ul>
<p className="wl-privacy" data-m="" style={{'--d': '260ms'}}><a href="/privacy">Privacy notice</a></p>
</div>
    );
    // Hand-placed (eval run 4): the page opens at its top, under the hero's ink and its wordmark, so the header's two
    // states for that place (data-under-ink, data-wm) are in the server's page: its first frame is already right.
    // HeaderGround and the wordmark keep them current from then on (scenes/site-header.tsx, scenes/hero-wordmark.tsx).
    return (
<div id="top" className={`ss ${v.themeClass}`} ref={v.setRoot} style={{minHeight: '100vh', width: '100%'}} data-under-ink="" data-wm="" suppressHydrationWarning>
<a href="#waitlist" className="skip">{open ? "Skip to sign up" : "Skip to the waitlist"}</a>
<header className="hdr">
<Ground />
<div className="wrap">
<nav className="nav" aria-label="Main">
<a href="#top" className="mark" aria-label="Signal Studio home"><span className="lv" aria-hidden="true"><svg className="lv-mark" viewBox="0 0 16 16" focusable="false" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="8" cy="8" r="2.87" fill="currentColor" /></svg></span><span className="mark-w">Signal Studio</span></a>
<div className="nav-links">
<a href="#venues">For venues</a>
<a href="#pricing">Pricing</a>
{open ? <a href={SIGN_IN_URL}>Sign in</a> : null}
<span className="nav-pill" aria-hidden="true" />
</div>
<div className="nav-r">
{open ? <HeaderSignUp /> : (<a href="#waitlist" className="btn btn-line btn-sm nav-join"><span>Join<span className="nav-join-x"> the waitlist</span></span><svg className="nav-join-a" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" focusable="false" aria-hidden="true"><path d="M3 8h9.5M8.5 4l4 4-4 4" /></svg></a>)}
<details className="nav-menu">
<summary className="nav-menu-b"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg><span className="nav-menu-t">Menu</span></summary>
<ul className="nav-menu-p">
<li><a href="#venues">For venues</a></li>
<li><a href="#pricing">Pricing</a></li>
{open ? <li><a href={SIGN_IN_URL}>Sign in</a></li> : null}
</ul>
</details>
</div>
</nav>
</div>
</header>
<main id="main" tabIndex="-1">
<section className="hero" id="tasks" aria-labelledby="hero-title" data-reveal="hero">
<div className="hero-ink">
{/* Hand-placed: the hero appears whole. The page's styles arrive with it, so a slow connection could draw the wordmark
    before the words under it had come, and move it up when they did. The second rule sits after the last of them. */}
<style>{".ss .hero-ink > .hero-in { display: none }"}</style>
<div className="wrap hero-in">
<HeroWordmark>
<p className="lede rise d2">Made for wedding venues. It keeps the work of every wedding in one place, in plain English, and gives each couple you book a private plan of their own. Nothing to set up.</p>
{open ? <HeroSignUp /> : (<>
{(v.wl.showForm) ? (<>
<form className="hero-form rise d3" method="post" noValidate={true} onSubmit={v.wl.submitHero} aria-busy={v.wl.busy}>
<label htmlFor="hero-email" className="hero-l">Email address</label>
<input id="hero-email" name="email" type="email" placeholder="you@example.ie" autoComplete="email" value={v.wl.email} onChange={v.wl.onEmail} aria-invalid={v.wl.invalidHero} aria-describedby="hero-msg" />
<input className="hp" type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" data-1p-ignore="true" data-lpignore="true" defaultValue="" />
<button type="submit" className={`btn btn-solid wl-btn ${v.wl.btnClsHero}`} aria-disabled={v.wl.busy}><span className="wl-spin" aria-hidden="true" /><span>{v.wl.btnLabelHero}</span></button>
</form>
<div id="hero-msg" className={`hero-msg ${v.wl.msgClsHero}`} aria-live="polite">{v.wl.msgHero}</div>
<noscript><p className="wl-nojs">Joining needs JavaScript. Or write to <a href="mailto:hello@signalstudio.ie">hello@signalstudio.ie</a> and we will add you.</p></noscript>
</>) : null}
{(v.wl.done) ? (<>
<p className="hero-done rise" id="hero-done" tabIndex={-1}><span className="hd-ck" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></span><span className="hd-t">You are on the list. We will email <b>{v.wl.email}</b> once, on {LAUNCH}, the day it opens.</span></p>
</>) : null}
<p className="trust rise d3">Everyone on the list gets access on {LAUNCH}. <a href="/privacy" className="trust-priv">Privacy notice</a></p>
</>)}
</HeroWordmark>
</div>
<style>{".ss .hero-ink > .hero-in { display: block }"}</style>
</div>
{/* Hand-placed (eval run 4): --hb-at is when the board's first frame starts to come up, with the wordmark's draw, so the band under the hero is never empty (scenes/hero-signal.css). */}
<div className="wrap hero-in hero-board" style={{ '--hb-at': BOARD_AT } as React.CSSProperties}>
<HeroBoard />
</div>
</section>
<WeddingTools />
<GiftHandover />
<GuestTimeline />
<VenueMap onJoin={this.venueCta} open={open} />
<section className="sec pr-sec" id="pricing" aria-labelledby="price-title" data-reveal="pricing">
<div className="wrap">
{/* Hand-placed: the pricing section (landing-review/build/07-pricing.md). Ask who is here, then show them their plan.
    The entrance is scenes/pricing-enter.tsx (data-pe parts); the rules are scenes/pricing.css. Keep when re-porting. */}
<header className="pr-head">
<h2 className="h2 pr-title" id="price-title" data-m="">Pick the plan that fits.</h2>
<p className="sub" data-m="" style={{'--d': '40ms'}}>{open ? "Creating an account is free. Pick a plan when you are ready." : <>Prices for launch on {LAUNCH}. Joining the waitlist is free.</>}</p>
<div className="pr-ask" role="group" aria-labelledby="pr-ask-q" data-m="" style={{'--d': '100ms'}}>
<p className="pr-ask-q" id="pr-ask-q">What do you run?</p>
<div className="chips">
{(v.runs).map((r: any, idx: number) => (<React.Fragment key={idx}>
<button type="button" className="chip" aria-pressed={r.pressed} onClick={r.pick}>{r.label}</button>
</React.Fragment>))}
</div>
</div>
</header>
{/* Venues comes first for the keyboard and screen readers, and first on a phone; on a wide screen it sits on the right. */}
<div className="plans" data-run={v.prRun}>
{/* Hand-placed (eval run 1): both cards share one row grid (subgrid, scenes/pricing.css), so the name, price,
    terms line, description, reasons and button sit level across the two. Each card's first note under its button
    answers what is charged first (founder, 17 Dec 2026: Pro has two weeks free; Venues is billed from the day it starts). Venues' terms are the founder's
    (17 Dec 2026): month to month, EUR 125 a month excluding VAT, 80 couples a year, EUR 5 for each extra couple. */}
<article className={`plan plan-feature ${v.hiOrg}`} aria-labelledby="plan-org" data-pe="card" style={{'--d': '160ms'}}>
<div className="plan-top"><h3 className="plan-name" id="plan-org">Venues</h3><span className="plan-tag">For wedding venues</span></div>
<p className="plan-price" data-pe="price" style={{'--d': '60ms'}}><b>€125</b><span>/month</span></p>
<p className="plan-terms" data-pe="worth" style={{'--d': '80ms'}}>Month to month, excluding VAT</p>
<p className="plan-desc" data-pe="desc" style={{'--d': '100ms'}}>Give every couple you book a private place to plan their wedding.</p>
<ul className="plan-list">
<li data-pe="row" style={{'--d': '120ms'}}>80 couple workspaces a year, included</li>
<li data-pe="row" style={{'--d': '140ms'}}>More than 80? €5 for each extra couple</li>
<li data-pe="row" style={{'--d': '160ms'}}>Couples never pay</li>
<li data-pe="row" style={{'--d': '180ms'}}>You see who has opened their gift. Their plans stay private.</li>
</ul>
<div className="plan-cta" data-pe="cta" style={{'--d': '200ms'}}>
{open ? <a href={venueMail()} className="btn plan-btn">{VENUE_LABEL}</a> : <a href="#waitlist" className="btn plan-btn" onClick={v.venueCta}>Join the waitlist</a>}
<p className="plan-mail">Billed monthly from the day you start.</p>
{open ? <p className="plan-mail plan-mail-2">This writes to <a href={venueMail()}>hello@signalstudio.ie</a>. We set it up with you.</p> : <p className="plan-mail plan-mail-2">or write to <a href="mailto:hello@signalstudio.ie?subject=Venues">hello@signalstudio.ie</a></p>}
</div>
</article>
<article className={`plan plan-pro ${v.hiPro}`} aria-labelledby="plan-pro" data-pe="card" style={{'--d': '80ms'}}>
<div className="plan-top"><h3 className="plan-name" id="plan-pro">Pro</h3><span className="plan-tag">Two weeks free</span></div>
<p className="plan-price"><b>€12</b><span>/month</span></p>
{/* Hand-placed (eval run 4): VAT is said once at every width. Where the terms line holds it on one line, it is said
    there; where it would wrap, it stays in the note under the button (scenes/pricing.css, .pr-vat-t and .pr-vat-n). */}
<p className="plan-terms">or €120 a year, two months free<span className="pr-vat-t">, excluding VAT</span></p>
<p className="plan-desc">For planners, suppliers and anyone working alone.</p>
<ul className="plan-list">
<li data-pe="row" style={{'--d': '200ms'}}>One account, every tool</li>
<li data-pe="row" style={{'--d': '230ms'}}>Board, timeline, analytics, files and chat</li>
<li data-pe="row" style={{'--d': '260ms'}}>Plain English, nothing to set up</li>
<li data-pe="row" style={{'--d': '290ms'}}>Month to month, cancel any time</li>
</ul>
<div className="plan-cta" data-pe="cta" style={{'--d': '340ms'}}>
{open ? <a href={SIGN_UP_URL} className="btn plan-btn">{SIGN_UP_LABEL}</a> : <a href="#waitlist" className="btn plan-btn">Join the waitlist</a>}
<p className="plan-mail">Two weeks free, then €12{'\u00a0'}a{'\u00a0'}month.<span className="pr-vat-n"> Prices exclude{'\u00a0'}VAT.</span></p>
</div>
</article>
</div>
</div>
</section>
<Pricing />
<section className="sec cl-sec field wl-ink" id="waitlist" aria-labelledby="wl-title" data-reveal="waitlist">
<div className="wrap cl-grid">
<div className="cl-form">
{/* Hand-placed: the close (landing-review/build/08-waitlist.md). A date, the form, three facts; the map beside it is the reward.
    The entrance (data-m) and the map's motion are scenes/waitlist-map.tsx; the rules are scenes/waitlist.css. Keep when re-porting. */}
{open ? <CloseSignUp facts={facts} /> : (<>
<h2 className="h2" id="wl-title" data-m="">{(v.wl.done) ? (<span className="wl-done-h" id="close-done" tabIndex={-1}>You are on the list.</span>) : (<>Opening <span className="nw">{LAUNCH}.</span></>)}</h2>
{(v.wl.done) ? (<p className="wl-date">We open on {LAUNCH}.</p>) : (<p className="sub" data-m="" style={{'--d': '40ms'}}>Project management for weddings, open that day to everyone on the list. We send one email, your invitation. Joining is free.</p>)}
{(v.wl.showForm) ? (<>
<form className="wl-form" method="post" noValidate={true} onSubmit={v.wl.submit} aria-busy={v.wl.busy}>
<div className="wl-field" data-m="" style={{'--d': '100ms'}}>
<label htmlFor="wl-email" className="field-l">Email address</label>
<div className="wl-line">
<input id="wl-email" name="email" className="wl-input" type="email" placeholder="you@example.ie" autoComplete="email" value={v.wl.email} onChange={v.wl.onEmail} aria-invalid={v.wl.invalid} aria-describedby="wl-msg" />
</div>
<input className="hp" type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" data-1p-ignore="true" data-lpignore="true" defaultValue="" />
<div id="wl-msg" className={`field-msg ${v.wl.msgCls}`} aria-live="polite">{(v.wl.msgCls) ? (<svg className="field-ic" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="7" /><path d="M8 4.6v4.2M8 11.1v.2" /></svg>) : null}<span>{v.wl.msg}</span></div>
</div>
<noscript><p className="wl-nojs">Joining needs JavaScript. Or write to <a href="mailto:hello@signalstudio.ie">hello@signalstudio.ie</a> and we will add you.</p></noscript>
<div className="runs" role="group" aria-labelledby="runs-q" aria-describedby="runs-hint" data-m="" style={{'--d': '160ms'}}>
<p className="runs-q" id="runs-q">What do you run?</p>
<p className="runs-hint" id="runs-hint">Optional. It tells us which invitation to send you.</p>
<div className="chips">
{(v.runs).map((r: any, idx: number) => (<React.Fragment key={idx}>
<button type="button" className={`chip ${r.cls}`} aria-pressed={r.pressed} onClick={r.pick}>{r.label}</button>
</React.Fragment>))}
</div>
{/* Hand-placed: what a venue sees opens over 200ms, so the form never jumps (scenes/waitlist.css, .runs-more). */}
<div className="runs-more" data-open={v.isVenue ? '' : undefined} inert={!v.isVenue}>
<div className="runs-more-in">
<p className="runs-yes">We will send you the venue invitation.</p>
{(!v.area) ? (<FindSquare id="wl-area" className="wl-area" compact={true} label="Where is your venue?" value={v.area} onChoose={v.areaChoose} />) : null}
</div>
</div>
</div>
{(v.area && v.areaEdit) ? (<FindSquare id="wl-area-change" className="wl-area" compact={true} label="Where is your venue?" value={v.area} onChoose={v.areaChoose} focusOnMount={true} />) : null}
{(v.area && !v.areaEdit) ? (<p className="wl-from" aria-live="polite">Joining from <b>{v.area}</b>. <button type="button" className="wl-change" onClick={v.areaChange} aria-label={`Change where you are joining from, now ${v.area}`}>Change</button></p>) : null}
{/* Hand-placed (eval run 3): the optional question sits before the button, so nobody submits before seeing it. */}
<div className="wl-go" data-m="" style={{'--d': '200ms'}}>
<button type="submit" className={`btn btn-solid wl-btn wl-submit ${v.wl.btnCls}`} aria-disabled={v.wl.busy}><span className="wl-spin" aria-hidden="true" /><span>{v.wl.btnLabel}</span></button>
</div>
{facts}
</form>
</>) : null}
{(v.wl.done) ? (<>
<div className="wl-done" role="status">
<span className="wl-check" aria-hidden="true"><svg width="44" height="44" viewBox="0 0 44 44" fill="none" strokeLinecap="round" strokeLinejoin="round"><circle className="ring" cx="22" cy="22" r="20.5" /><path className="draw" d="m14 22.5 5.5 5.5L30 17" /></svg></span>
{(v.isVenue) ? (
<p className="wl-done-s">We will email <b>{v.wl.email}</b> once, that day. To get in touch sooner, write to <a href="mailto:hello@signalstudio.ie">hello@signalstudio.ie</a>.</p>
) : (
<p className="wl-done-s">We will email <b>{v.wl.email}</b> once, that day.</p>
)}
{(v.area) ? (<p className="wl-done-map"><i className="wl-sw" aria-hidden="true" />You are on the map: {v.area}.</p>) : null}
<button type="button" className="btn btn-line btn-sm" onClick={v.wl.reset}>Use a different email</button>
</div>
</>) : null}
</>)}
</div>
<WaitlistMap joined={v.joinedClose} open={open} />
</div>
</section>
</main>
<footer className="foot4" data-reveal="foot">
<div className="wrap">
<div className="f4-top">
<div className="f4-brand">
<a href="#top" className="mark f4-mark" aria-label="Signal Studio, back to top"><span className="lv" aria-hidden="true"><svg className="lv-mark" viewBox="0 0 16 16" focusable="false" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="8" cy="8" r="2.87" fill="currentColor" /></svg></span>Signal Studio</a>
<p className="f4-line">Know what needs you today.</p>
</div>
<nav className="f4-cols" aria-label="Footer">
<div className="f4-col"><h3 className="f4-h">Product</h3><ul><li><a href="#venues">For venues</a></li><li><a href="#pricing">Pricing</a></li></ul></div>
<div className="f4-col"><h3 className="f4-h">Company</h3><ul><li><a href="mailto:hello@signalstudio.ie" aria-label="Contact: hello@signalstudio.ie">hello@signalstudio.ie</a></li><li><span>Limerick, Ireland</span></li></ul></div>
<div className="f4-col"><h3 className="f4-h">Legal</h3><ul><li><a href="/privacy">Privacy notice</a></li><li><a href="/terms">Terms</a></li></ul></div>
</nav>
</div>
<div className="f4-base">
<p className="f4-legal">© Signal Studio Limited. Registered in Ireland, <span className="nw">CRO 823488</span>.</p>
</div>
</div>
</footer>
<QuietSticky selector="#pricing .pr-ask, #pricing .plan, #waitlist .wl-form, #waitlist .lc-close" onChange={v.onQuiet} />
<div className={`sticky-cta ${v.stickyCls}`} aria-hidden={v.stickyHidden}>{open ? <a href={SIGN_UP_URL} className="btn btn-solid" tabIndex={v.stickyTab}>{SIGN_UP_LABEL}</a> : <a href="#waitlist" className="btn btn-solid" tabIndex={v.stickyTab}>Join the waitlist</a>}</div>
</div>
    );
  }
}

export default LandingV3;
