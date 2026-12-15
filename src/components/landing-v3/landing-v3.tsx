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
import { GiftScene } from "./scenes/gift-scene";
// Hand-placed: the couple's three tools, played through under the hero. Keep when re-porting.
import { WeddingTour } from "./scenes/wedding-tour";
import { GiftTimeline } from "./scenes/gift-timeline";
import { VenueMap } from "./scenes/venue-map";
import { PricingEnter } from "./scenes/pricing-enter";
import { WaitlistMap } from "./scenes/waitlist-map";
import { HeroMessages } from "./scenes/hero-messages";
import { CARRIES, LIFE, LIFE_CARDS, STEPS, glide } from "./scenes/board-life";
import { readMotion } from "./motion/scene";
import "./scenes/board-life.css";
import { HeroSignal } from "./scenes/hero-signal";
// Hand-placed: the header's island and the ground it floats over. Keep this import, and <HeaderGround /> in the header, when re-porting.
import { HeaderGround } from "./scenes/site-header";

const USE_CASE = { Venue: "venues", "Something else": "other" };
// What each choice reads as on the page. The stored values above are unchanged.
const RUN_LABEL = { Venue: "A wedding venue", "Something else": "Something else" };

const CARDS = [{"id": "c0", "col": 0, "title": "Agree the winter price list"}, {"id": "c1", "col": 0, "title": "Order the heating manifold"}, {"id": "c2", "col": 0, "title": "Reprint the faded welcome sign"}, {"id": "c3", "col": 0, "title": "Hire extra glassware for the launch evening"}, {"id": "c14", "col": 1, "title": "Reprint the faded welcome sign"}, {"id": "c4", "col": 1, "title": "Order tonic and the good olives"}, {"id": "c5", "col": 1, "title": "Menu tasting at The Orchard"}, {"id": "c6", "col": 1, "title": "Build the Saturday run-sheet"}, {"id": "c15", "col": 2, "title": "Order tonic and the good olives"}, {"id": "c7", "col": 2, "title": "Approve the seating plan"}, {"id": "c8", "col": 2, "title": "Chase florist deposit"}, {"id": "c9", "col": 2, "title": "Confirm the band’s arrival time with The Lindens"}, {"id": "c13", "col": 3, "title": "Approve the seating plan"}, {"id": "c10", "col": 3, "title": "Sign off the winter menu"}, {"id": "c11", "col": 3, "title": "Approve the brochure copy"}, {"id": "c12", "col": 3, "title": "Lay out the long table for twenty"}];
const COL_BASE = [23, 7, 5, 4];

const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
const EASE_IO = 'cubic-bezier(0.77, 0, 0.175, 1)';
// Hand-placed, not from the canvas port: the waitlist's messages and timings.
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const WL_FAULT = 'We could not add you just now. Try again in a moment, or write to hello@signalstudio.ie.';
const WL_OFFLINE = 'You appear to be offline. Check your connection, then try again.';
const WL_SLOW = 'That is taking longer than it should. Check your connection and try again, or write to hello@signalstudio.ie.';
const WL_WAIT = 12000;
// How long Undo stays after a tick, and how long it lingers once the pointer or focus leaves it.
const UNDO_FOR = 9000;
const UNDO_LINGER = 3000;

class LandingV3 extends React.Component<any, any> {
  constructor(props) {
    super(props);
    this.state = {
      run: null, done: [], gone: [], toast: [], bump: false, say: '', cue: null, rover: 'c0', flashRun: false,
      // the board's working moment (board-life.ts): steps ticked on the tasting, Mara's reply, and where each moving card is
      steps: STEPS.from, replied: false, moved: 0, waited: 0, picked: 0,
      email: '', wl: 'idle', wlKind: null, wlMsg: '', wlFrom: 'close',
      sticky: false, vp: false, vpWide: false
    };
    this.timers = [];
    this.root = null;
    this.played = {};
    this.setRoot = (el) => { if (el) this.root = el; };
    this.state.theme = null;
  }

  later(fn, ms) { const t = setTimeout(fn, ms); this.timers.push(t); return t; }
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
  // a small dot that travels between two points on screen (done goes somewhere)
  flyDot(fromEl, toEl, opt) {
    if (!fromEl || !toEl || !this.root || this.reduced() || !document.body.animate) { if (opt && opt.done) opt.done(); return; }
    const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
    const sx = a.left + a.width / 2, sy = a.top + a.height / 2;
    const ex = (opt && opt.toLeft) ? b.left + 14 : b.left + b.width / 2, ey = b.top + b.height / 2;
    const dot = document.createElement('span');
    dot.className = 'fly-dot'; dot.setAttribute('aria-hidden', 'true');
    dot.style.left = (sx - 5) + 'px'; dot.style.top = (sy - 5) + 'px';
    this.root.appendChild(dot);
    const dx = ex - sx, dy = ey - sy, lift = Math.min(80, Math.abs(dx) * 0.25 + 24);
    const an = dot.animate([
      { transform: 'translate(0, 0) scale(1)' },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - lift}px) scale(1.15)`, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(.55)` }
    ], { duration: 480, delay: (opt && opt.delay) || 0, easing: EASE_OUT, fill: 'both' });
    an.onfinish = () => { dot.remove(); if (opt && opt.done) opt.done(); };
  }

  componentDidMount() {
    // mounted again (as development's strict mode does): the board's moment may play
    this.dead = false; this.lifePlayed = false; this.boardSeen = false; this.boardRest = false;
    this.adoptEarlyInput();
    try {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const q = new URLSearchParams(window.location.search).get('theme');
      const forced = q === 'light' || q === 'dark' ? q : null;
      const pick = () => this.setState({ theme: forced || (mq.matches ? 'dark' : 'light') });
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
    // the board's working moment waits until the board is at rest (the hero's messages are done with it)
    // and half of it is in view; pressing or focusing anything on it ends the moment for good
    const board = root.querySelector('.win');
    if (board) {
      const go = () => { if (this.boardSeen && this.boardRest) this.playBoard(); };
      this.boardIo = new IntersectionObserver((en) => {
        en.forEach((e) => { if (e.intersectionRatio >= 0.5) { this.boardSeen = true; this.boardIo.disconnect(); go(); } });
      }, { threshold: [0.5] });
      this.boardIo.observe(board);
      this.onBoardRest = () => { this.boardRest = true; go(); };
      root.addEventListener('board:rest', this.onBoardRest);
      this.onBoardTouch = () => { this.touched = true; };
      board.addEventListener('pointerdown', this.onBoardTouch);
      board.addEventListener('focusin', this.onBoardTouch);
      this.boardEl = board;
    }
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
    if (this.root && this.onPress) this.root.removeEventListener('pointerdown', this.onPress);
    if (this.root && this.onFocusIn) this.root.removeEventListener('focusin', this.onFocusIn);
    if (this.onKeyNav) document.removeEventListener('keydown', this.onKeyNav, true);
    if (this.onPointerNav) document.removeEventListener('pointerdown', this.onPointerNav, true);
    if (this.onScroll) window.removeEventListener('scroll', this.onScroll);
    if (this.onResize) window.removeEventListener('resize', this.onResize);
    if (this.root && this.onAnchor) this.root.removeEventListener('click', this.onAnchor);
    if (this.onMenuKey) document.removeEventListener('keydown', this.onMenuKey);
    if (this.onMenuOut) document.removeEventListener('pointerdown', this.onMenuOut);
    if (this.root && this.onBoardRest) this.root.removeEventListener('board:rest', this.onBoardRest);
    if (this.boardEl && this.onBoardTouch) { this.boardEl.removeEventListener('pointerdown', this.onBoardTouch); this.boardEl.removeEventListener('focusin', this.onBoardTouch); }
    if (this.glider) this.glider.drop();
    this.dead = true;
    this.timers.forEach(clearTimeout);
    [this.io, this.boardIo, this.stickyIo].concat(this.ios || []).forEach((o) => { if (o) o.disconnect(); });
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
      // you are on the signal now: the nav mark pings once
      this.anim(this.$('.nav .mark .lv'), [{ boxShadow: '0 0 0 0 color-mix(in srgb, var(--accent) 55%, transparent)' }, { boxShadow: '0 0 0 10px color-mix(in srgb, var(--accent) 0%, transparent)' }], { duration: 640, delay: 300, fill: 'none' });
    }
  }

  onReveal(name) {
    if (this.played[name]) return;
    this.played[name] = true;
    if (name === 'venues') this.later(() => this.setState({ vp: true }), this.reduced() ? 0 : 640);
  }

  // ---------- the board's working moment (board-life.ts) ----------
  // Ordinary things the team does on the board's own cards, one after another, the work moving along the board a
  // column at a time; then the board is the reader's.
  playBoard() {
    if (this.lifePlayed) return;
    this.lifePlayed = true;
    const m = readMotion();
    // where the board scrolls sideways (a phone), the cards it would move are out of sight: only the invitation
    const last = this.$('.win .col:nth-child(4)'), area = this.$('.win .board');
    const whole = !!(last && area && last.getBoundingClientRect().right <= area.getBoundingClientRect().right + 1);
    if (m.rest || m.reduced || this.touched || !whole) { this.cueBoard(); return; }
    this.lifeSlow = m.slow;
    // at(ms): a beat's time from the start; inside a beat, ms counts from that beat
    const at = (ms, fn) => this.later(() => { if (!this.touched && !this.dead) fn(); }, ms * m.slow);
    const card = (id) => this.$(`.win [data-card="${id}"] .tk`);
    // a face on the card says who did it: it swells a touch and rings once
    const ping = (el) => this.anim(el, [
      { transform: 'scale(1)', boxShadow: '0 0 0 0 color-mix(in srgb, currentColor 50%, transparent)' },
      { transform: 'scale(1.16)', boxShadow: '0 0 0 4px color-mix(in srgb, currentColor 24%, transparent)', offset: 0.35 },
      { transform: 'scale(1)', boxShadow: '0 0 0 9px color-mix(in srgb, currentColor 0%, transparent)' }
    ], { duration: 760, fill: 'none' });
    at(LIFE.step, () => {
      const c = card(LIFE_CARDS.step);
      ping(c && c.querySelector('.prog .av'));
      at(260, () => this.setState({ steps: STEPS.from + 1 }, () => this.roll(c && c.querySelector('.prog-n'))));
    });
    at(LIFE.done, () => {
      const c = card(LIFE_CARDS.done);
      ping(c && c.querySelector('.av'));
      at(320, () => this.teamTick(LIFE_CARDS.done));
    });
    at(LIFE.reply, () => this.setState({ replied: true }));
    at(LIFE.move, () => this.carry('moved'));
    // whoever has the card says so with their face, then it goes
    const handOn = (key) => {
      const c = card(CARRIES[key].from);
      ping(c && c.querySelector('.av'));
      at(LIFE.lift, () => this.carry(key));
    };
    at(LIFE.wait, () => handOn('waited'));
    at(LIFE.pick, () => handOn('picked'));
    at(LIFE.cue, () => this.cueBoard());
  }
  // a number on the board changes: the new one drops into place
  roll(el) { this.anim(el, [{ transform: 'translateY(-55%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, fill: 'none' }); }
  colCount(i) { return this.$(`.win .col:nth-child(${i + 1}) .col-t .n`); }
  // a card is picked up from its column and set down at the top of the next (CARRIES in board-life.ts)
  carry(key) {
    const { from: a, to: b, cols } = CARRIES[key];
    const from = this.$(`.win [data-card="${a}"] .tk`), to = this.$(`.win [data-card="${b}"] .tk`), host = this.$('.win');
    if (!from || !to || !host || !host.animate) { this.setState({ [key]: 2 }); return; }
    const g = glide(from, to, host, LIFE.glide * (this.lifeSlow || 1));
    this.glider = g;
    this.setState({ [key]: 1 }, () => {
      this.roll(this.colCount(cols[0]));
      requestAnimationFrame(() => g.fly().then(() => {
        if (this.dead) return;
        // the card itself fades in under its copy, and only then does the copy go: no blink as it lands
        this.setState({ [key]: 2 }, () => { this.roll(this.colCount(cols[1])); this.later(() => { g.drop(); if (this.glider === g) this.glider = null; }, LIFE.settle); });
      }));
    });
  }
  // someone on the team ticks a card: as the reader's tick looks, with no message and nothing to undo
  teamTick(id) {
    if (this.state.done.indexOf(id) !== -1) return;
    this.setState({ done: this.state.done.concat(id) });
    const chip = this.$('.tdone');
    this.later(() => this.flyDot(this.$(`.win [data-card="${id}"] .tk-ck`), chip, { toLeft: true, delay: 0 }), 120);
    this.goneT = this.goneT || {};
    this.goneT[id] = this.later(() => {
      this.setState((st) => ({ gone: st.gone.concat(id), bump: true }));
      this.anim(chip, [{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 240, fill: 'none' });
      clearTimeout(this.bumpT); this.bumpT = this.later(() => this.setState({ bump: false }), 360);
    }, 600);
  }

  cueBoard() {
    if (this.reduced() || this.touched) return;
    const first = this.visibleCards()[0];
    if (!first) return;
    // "what needs you": the late chips light in reading order, then the first card invites a tick
    const late = this.$$('.win .dc.late');
    late.forEach((el, i) => this.anim(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 280, delay: i * 50, fill: 'none' }));
    const lead = Math.min(late.length, 12) * 50 + 200;
    this.later(() => { if (!this.touched) this.setState({ cue: first.id }); }, lead);
    this.later(() => this.setState({ cue: null }), lead + 1900);
  }

  // ---------- board ----------
  visibleCards() { return CARDS.filter((c) => this.state.gone.indexOf(c.id) === -1 && this.onBoard(c.id)); }
  // a moving card is in its own column until it moves, then in its place in the next (CARRIES in board-life.ts)
  onBoard(id) {
    for (const key of Object.keys(CARRIES)) {
      const s = this.state[key];
      if (id === CARRIES[key].from) return s === 0;
      if (id === CARRIES[key].to) return s === 2;
    }
    return true;
  }
  focusCard(id) {
    this.later(() => { const el = this.$(`[data-card="${id}"] .tk-ck`); if (el) el.focus(); }, 30);
  }
  tick(id, ev) {
    this.touched = true;
    const card = CARDS.find((c) => c.id === id);
    if (!card || this.state.done.indexOf(id) !== -1) return;
    const kb = !!(ev && ev.detail === 0);
    const vis = this.visibleCards(); const at = vis.findIndex((c) => c.id === id);
    const next = (vis[at + 1] || vis[at - 1] || {}).id;
    this.goneT = this.goneT || {};
    clearTimeout(this.toastT); clearTimeout(this.bumpT);
    const toast = (this.state.toast || []).concat(id);
    this.setState({ done: this.state.done.concat(id), toast: toast, say: card.title + ' marked done. Undo is in the message at the top of the board.', cue: null, kb: kb });
    this.undoUntil = Date.now() + UNDO_FOR;
    // the circle fills and the title is struck; a dot carries the work to the "done" count,
    // which counts it on landing; only then does the card fold away
    const chip = this.$('.tdone');
    this.later(() => this.flyDot(this.$(`[data-card="${id}"] .tk-ck`), chip, { toLeft: true, delay: 0 }), kb ? 40 : 120);
    this.goneT[id] = this.later(() => {
      this.setState((st) => ({ gone: st.gone.concat(id), bump: true, rover: next || st.rover }));
      if (kb && next) this.focusCard(next);
      this.anim(chip, [{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 240, fill: 'none' });
      clearTimeout(this.bumpT); this.bumpT = this.later(() => this.setState({ bump: false }), 360);
    }, kb ? 440 : 600);
    this.toastT = this.later(() => this.setState({ toast: [] }), UNDO_FOR);
  }
  undo() {
    const ids = this.state.toast || [];
    if (!ids.length) return;
    clearTimeout(this.toastT);
    ids.forEach((id) => { if (this.goneT && this.goneT[id]) clearTimeout(this.goneT[id]); });
    const first = ids[0];
    const say = ids.length === 1 ? CARDS.find((c) => c.id === first).title + ' is back on the board.' : ids.length + ' cards are back on the board.';
    this.setState({ done: this.state.done.filter((x) => ids.indexOf(x) === -1), gone: this.state.gone.filter((x) => ids.indexOf(x) === -1), toast: [], rover: first, say: say });
    this.focusCard(first);
    this.later(() => {
      const card = this.$(`[data-card="${first}"] .tk`);
      this.flyDot(this.$('.tdone'), this.$(`[data-card="${first}"] .tk-ck`), { done: () => this.anim(card, [{ transform: 'scale(.97)' }, { transform: 'none' }], { duration: 220, fill: 'none' }) });
    }, 60);
  }
  boardKey(e) {
    const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Home: 'first', End: 'last' };
    if (!(e.key in keys)) return;
    const vis = this.visibleCards(); if (!vis.length) return;
    const at = Math.max(0, vis.findIndex((c) => c.id === this.state.rover));
    const k = keys[e.key];
    const to = k === 'first' ? 0 : k === 'last' ? vis.length - 1 : Math.min(vis.length - 1, Math.max(0, at + k));
    e.preventDefault();
    this.setState({ rover: vis[to].id });
    this.focusCard(vis[to].id);
  }

  renderBoard() {
    const { done, gone, toast, bump, say, cue, rover, steps, replied, moved } = this.state;
    const carries = Object.keys(CARRIES).map((key) => ({ ...CARRIES[key], s: this.state[key] }));
    const bd = { bump: bump ? 'bump' : '', say: say, undo: () => this.undo(), key: (e) => this.boardKey(e),
      // Undo never leaves while the pointer or focus is on it, and never sooner than it promised
      hold: () => clearTimeout(this.toastT),
      release: () => { clearTimeout(this.toastT); if ((this.state.toast || []).length) this.toastT = this.later(() => this.setState({ toast: [] }), Math.max(UNDO_LINGER, (this.undoUntil || 0) - Date.now())); } };
    const n = COL_BASE.slice();
    const vis = this.visibleCards();
    const roverId = vis.some((c) => c.id === rover) ? rover : (vis[0] || {}).id;
    CARDS.forEach((c) => {
      const isDone = done.indexOf(c.id) !== -1, isGone = gone.indexOf(c.id) !== -1;
      // a moving card: lifted out of its column (its place closes), and its place in the next opens as it is carried there
      const lifted = carries.some((k) => c.id === k.from && k.s > 0), landing = carries.some((k) => c.id === k.to && k.s === 1);
      const shut = lifted || carries.some((k) => c.id === k.to && k.s === 0);
      if (isGone) n[c.col] -= 1;
      bd[c.id] = { p: isDone ? 'true' : 'false', c: (isDone ? 'is-done' : '') + (cue === c.id ? ' cue' : '') + (isDone && this.state.kb ? ' kb' : '') + (lifted ? ' is-lifted' : '') + (landing ? ' is-landing' : '') + (c.id === LIFE_CARDS.reply && replied && !moved ? ' bl-heard' : ''), w: isGone || shut ? 'is-gone' : '',
        ti: c.id === roverId ? 0 : -1, t: (e) => (isDone ? null : this.tick(c.id, e)),
        // a press anywhere on the card ticks it; the circle is still the button, so it is not counted twice
        tc: (e) => { if (isDone || (e.target.closest && e.target.closest('.tk-ck'))) return; this.tick(c.id, e); } };
    });
    carries.forEach((k) => { if (k.s > 0) n[k.cols[0]] -= 1; if (k.s === 2) n[k.cols[1]] += 1; });
    bd.steps = steps + '/' + STEPS.of;
    bd.dots = Array.from({ length: STEPS.of }, (_, i) => <i key={i} className={i < steps ? (steps > STEPS.from && i === steps - 1 ? 'on bl-new' : 'on') : undefined} />);
    bd.replied = replied;
    n.forEach((v, i) => { bd['n' + i] = String(v); bd['m' + i] = '+' + (v - vis.filter((c) => c.col === i).length) + ' more'; });
    bd.doneLabel = (58 + gone.length) + ' done';
    const ts = toast || [];
    const tc = ts.length === 1 ? CARDS.find((c) => c.id === ts[0]) : null;
    bd.toastLead = ts.length > 1 ? ts.length + ' done' : tc ? 'Done' : '';
    bd.toastRest = tc ? ': ' + tc.title : '';
    bd.toastCls = ts.length ? 'on' : '';
    bd.undoTab = ts.length ? 0 : -1;
    return bd;
  }

  // ---------- waitlist: one state, two forms ----------
  // Every failure lands the same way: the message is the field's description, and focus goes to the field.
  wlFail(from, msg, kind) {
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
      this.later(() => { const el = this.$(from === 'hero' ? '#hero-done' : '#close-done'); if (el) el.focus(); }, 40);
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
      reset: () => { this.setState({ wl: 'idle', wlKind: null, email: '', wlMsg: '', wlFrom: 'close' }); this.later(() => { const el = this.$('#wl-email'); if (el) el.focus(); }, 40); }
    };
  }

  renderVals() {
    const labels = ['Venue', 'Something else'];
    const run = this.state.run;
    const sticky = this.state.sticky && this.state.wl !== 'done';
    return {
      themeClass: this.state.theme || '',
      setRoot: this.setRoot,
      bd: this.renderBoard(),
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
      venueCta: () => { this.setState({ run: 'Venue', flashRun: true }); this.later(() => this.setState({ flashRun: false }), 1400); },
      stickyCls: sticky ? 'on' : '', stickyHidden: sticky ? 'false' : 'true', stickyTab: sticky ? '0' : '-1',
      runs: labels.map((l, i) => ({
        label: RUN_LABEL[l] || l, cls: this.state.flashRun && l === 'Venue' ? 'flash' : '',
        checked: run === l ? 'true' : 'false',
        ti: (run ? run === l : i === 0) ? '0' : '-1',
        // the answer is optional, so pressing the chosen chip again takes it back
        pick: () => this.setState({ run: run === l ? null : l }),
        key: (e) => {
          const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!step) return;
          e.preventDefault();
          const next = labels[(i + step + labels.length) % labels.length];
          this.setState({ run: next });
          this.later(() => { const b = (this.root || document).querySelectorAll('.runs [role="radio"]')[labels.indexOf(next)]; if (b) b.focus(); }, 20);
        }
      }))
    };
  }

  render() {
    const v = this.renderVals();
    return (
<div id="top" className={`ss ${v.themeClass}`} ref={v.setRoot} style={{minHeight: '100vh', width: '100%'}}>
<a href="#waitlist" className="skip">Skip to the waitlist</a>
<header className="hdr">
<HeaderGround />
<div className="wrap">
<nav className="nav" aria-label="Main">
<a href="#top" className="mark" aria-label="Signal Studio home"><span className="lv" aria-hidden="true"><svg className="lv-mark" viewBox="0 0 16 16" focusable="false" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="8" cy="8" r="2.87" fill="currentColor" /></svg></span>Signal Studio</a>
<div className="nav-links">
<a href="#venues">For venues</a>
<a href="#pricing">Pricing</a>
<span className="nav-pill" aria-hidden="true" />
</div>
<div className="nav-r">
<a href="#waitlist" className="btn btn-line btn-sm nav-join"><span>Join<span className="nav-join-x"> the waitlist</span></span><svg className="nav-join-a" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" focusable="false" aria-hidden="true"><path d="M3 8h9.5M8.5 4l4 4-4 4" /></svg></a>
<details className="nav-menu">
<summary className="nav-menu-b"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg><span className="nav-menu-t">Menu</span></summary>
<ul className="nav-menu-p">
<li><a href="#venues">For venues</a></li>
<li><a href="#pricing">Pricing</a></li>
</ul>
</details>
</div>
</nav>
</div>
</header>
<main id="main" tabIndex="-1">
<section className="hero" id="tasks" aria-labelledby="hero-title" data-reveal="hero">
<div className="hero-ink"><HeroSignal />
<div className="wrap hero-in">
<h1 className="h1 hl" id="hero-title"><span className="w"><span style={{'--k': '0'}}>Project</span></span> <span className="w"><span style={{'--k': '1'}}>management</span></span> <span className="w"><span style={{'--k': '2'}}>for</span></span> <span className="w"><span style={{'--k': '3'}}>weddings<em>.</em></span></span></h1>
<p className="lede rise d2">Signal Studio keeps the work of every wedding in one place, in plain English, and gives each couple you book a private plan of their own. Made for wedding venues. Nothing to set up.</p>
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
<p className="hero-done rise" id="hero-done" tabIndex={-1}><span className="hd-ck" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></span><span className="hd-t">You are on the list. We will email <b>{v.wl.email}</b> once, when your access is ready.</span></p>
</>) : null}
<p className="trust rise d3">Access opens in small batches. We email you once, when yours is ready. <a href="/privacy" className="trust-priv">Privacy notice</a></p>
<p className="trust trust-org rise d3">Run a wedding venue? <a href="#venues" className="trust-link">See what your couples get <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" /></svg></a></p>
<ul className="hero-facts rise d3" aria-label="About Signal Studio">
<li>Signal Studio Limited</li>
<li>Registered in Ireland</li>
<li>Workspace data stored mainly in the EU</li>
<li>No advertising trackers</li>
<li>Your work is never used to train a model</li>
</ul>
</div>
</div>
<div className="wrap hero-in hero-board">
<div className="win-wrap rise d4" id="sample">
<HeroMessages />
<div className="win" role="group" aria-label="A working sample of the task board for The Orchard" data-reveal="board">
<aside className="side" aria-hidden="true">
<span className="mark"><span className="lv" aria-hidden="true"><svg className="lv-mark" viewBox="0 0 16 16" focusable="false" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="8" cy="8" r="2.87" fill="currentColor" /></svg></span>Signal Studio</span>
<div className="side-search"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4-4" /></svg>Find a task</div>
<div className="side-ws"><span className="lg">O</span><span><b>The Orchard, events</b><small>Adare</small></span></div>
<span className="side-i"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></svg>Home</span>
<span className="side-i"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 17l5-6 4 4 4-7 5 9" /></svg>Overview</span>
<span className="side-i"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><rect x="3" y="4" width="7" height="7" rx="1.5" /><rect x="14" y="4" width="7" height="7" rx="1.5" /><rect x="3" y="15" width="7" height="5" rx="1.5" /><rect x="14" y="15" width="7" height="5" rx="1.5" /></svg>Projects</span>
<span className="side-h">Tasks</span>
<span className="side-i on"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><rect x="3" y="4" width="5" height="16" rx="1.5" /><rect x="10" y="4" width="5" height="10" rx="1.5" /><rect x="17" y="4" width="4" height="13" rx="1.5" /></svg>Board</span>
<span className="side-i"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></svg>List</span>
<span className="side-i"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>Calendar</span>
<span className="side-h">{"\u200b"}</span>
<span className="side-i"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" /><path d="M14 3v5h5" /></svg>Files</span>
<span className="side-i"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 20V11M12 20V4M19 20v-6" /></svg>Analytics</span>
<span className="side-i"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16v11H9l-5 4z" /></svg>Chat</span>
</aside>
<div className="board-area">
<div className="tbar">
<span className="tseg" aria-hidden="true"><span className="on"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><rect x="3" y="4" width="5" height="16" rx="1.5" /><rect x="10" y="4" width="5" height="10" rx="1.5" /><rect x="17" y="4" width="4" height="13" rx="1.5" /></svg>Board</span><span><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></svg>List</span><span><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17" /></svg>Calendar</span></span>
<span className="tgroup" aria-hidden="true">Group by <b>Stage</b><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg></span>
<span className="tdone-slot"><span className={`win-toast ${v.bd.toastCls}`} onMouseEnter={v.bd.hold} onMouseLeave={v.bd.release} onFocus={v.bd.hold} onBlur={v.bd.release}><span className="wt-ck" aria-hidden="true"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></span><span className="wt-t">{v.bd.toastLead}<span className="wt-what">{v.bd.toastRest}</span></span><button type="button" className="wt-u" onClick={v.bd.undo} tabIndex={v.bd.undoTab}>Undo</button></span><span className={`tdone ${v.bd.bump}`}><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" fill="var(--good)" /><path d="m8 12 3 3 5-6" stroke="var(--lv3-c-ffffff)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg><span className="done-n">{v.bd.doneLabel}</span></span></span><span className="tfind" aria-hidden="true"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4-4" /></svg>Find a task</span>
</div>
<div className="board" onKeyDown={v.bd.key}>
<div className="col">
<div className="col-h"><div className="col-t"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /></svg><b>To do</b><span className="n">{v.bd.n0}</span></div>
</div>
<div className={`tkw ${v.bd.c0.w}`} data-card="c0"><div className="tkw-in">
<div className={`tk ${v.bd.c0.c}`} onClick={v.bd.c0.tc}><div className="tk-b"><button type="button" className="tk-ck" tabIndex={v.bd.c0.ti} aria-pressed={v.bd.c0.p} onClick={v.bd.c0.t} aria-label="Mark done: Agree the winter price list"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button><span className="tk-t" aria-hidden="true">Agree the winter price list</span>
<div className="tk-row"><span className="dc late"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17" /></svg>7 days late</span><span className="av" aria-hidden="true" style={{background: 'var(--tone-plum-bg)', color: 'var(--tone-plum-fg)'}}>OB</span></div>
<div className="tk-row"><span className="pj"><i style={{background: 'var(--lv3-c-16a34a)'}} />Winter launch</span></div></div></div>
</div></div>
<div className={`tkw ${v.bd.c1.w}`} data-card="c1"><div className="tkw-in">
<div className={`tk ${v.bd.c1.c}`} onClick={v.bd.c1.tc}><div className="tk-b"><button type="button" className="tk-ck" tabIndex={v.bd.c1.ti} aria-pressed={v.bd.c1.p} onClick={v.bd.c1.t} aria-label="Mark done: Order the heating manifold"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button><span className="tk-t" aria-hidden="true">Order the heating manifold</span>
<div className="tk-row"><span className="dc late"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17" /></svg>4 days late</span><span className="av" aria-hidden="true" style={{background: 'var(--tone-blue-bg)', color: 'var(--tone-blue-fg)'}}>TR</span></div>
<div className="tk-row"><span className="pj"><i style={{background: 'var(--lv3-c-2563eb)'}} />Barn roof</span></div></div></div>
</div></div>
<div className={`tkw ${v.bd.c2.w}`} data-card="c2"><div className="tkw-in">
<div className={`tk ${v.bd.c2.c}`} onClick={v.bd.c2.tc}><div className="tk-b"><button type="button" className="tk-ck" tabIndex={v.bd.c2.ti} aria-pressed={v.bd.c2.p} onClick={v.bd.c2.t} aria-label="Mark done: Reprint the faded welcome sign"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button><span className="tk-t" aria-hidden="true">Reprint the faded welcome sign</span>
<div className="tk-row"><span className="dc late"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17" /></svg>3 days late</span><span className="av" aria-hidden="true" style={{background: 'var(--tone-amber-bg)', color: 'var(--tone-amber-fg)'}}>NK</span></div>
<div className="tk-row"><span className="pj"><i style={{background: 'var(--lv3-c-7c3aed)'}} />Mara &amp; Finn</span></div></div></div>
</div></div>
<div className={`tkw ${v.bd.c3.w}`} data-card="c3"><div className="tkw-in">
<div className={`tk ${v.bd.c3.c}`} onClick={v.bd.c3.tc}><div className="tk-b"><button type="button" className="tk-ck" tabIndex={v.bd.c3.ti} aria-pressed={v.bd.c3.p} onClick={v.bd.c3.t} aria-label="Mark done: Hire extra glassware for the launch evening"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button><span className="tk-t" aria-hidden="true">Hire extra glassware for the launch evening</span>
<div className="tk-row"><span className="dc late"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17" /></svg>2 days late</span><span className="av" aria-hidden="true" style={{background: 'var(--tone-amber-bg)', color: 'var(--tone-amber-fg)'}}>NK</span></div>
<div className="tk-row"><span className="pj"><i style={{background: 'var(--lv3-c-16a34a)'}} />Winter launch</span></div></div></div>
</div></div>
<p className="col-more">{v.bd.m0}</p>
</div>
<div className="col">
<div className="col-h"><div className="col-t"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none" /></svg><b>In progress</b><span className="n">{v.bd.n1}</span></div>
</div>
<div className={`tkw ${v.bd.c14.w}`} data-card="c14"><div className="tkw-in">
<div className={`tk ${v.bd.c14.c}`} onClick={v.bd.c14.tc}><div className="tk-b"><button type="button" className="tk-ck" tabIndex={v.bd.c14.ti} aria-pressed={v.bd.c14.p} onClick={v.bd.c14.t} aria-label="Mark done: Reprint the faded welcome sign"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button><span className="tk-t" aria-hidden="true">Reprint the faded welcome sign</span>
<div className="tk-row"><span className="dc late"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17" /></svg>3 days late</span><span className="av" aria-hidden="true" style={{background: 'var(--tone-amber-bg)', color: 'var(--tone-amber-fg)'}}>NK</span></div>
<div className="tk-row"><span className="pj"><i style={{background: 'var(--lv3-c-7c3aed)'}} />Mara &amp; Finn</span></div></div></div>
</div></div>
<div className={`tkw ${v.bd.c4.w}`} data-card="c4"><div className="tkw-in">
<div className={`tk ${v.bd.c4.c}`} onClick={v.bd.c4.tc}><div className="tk-b"><button type="button" className="tk-ck" tabIndex={v.bd.c4.ti} aria-pressed={v.bd.c4.p} onClick={v.bd.c4.t} aria-label="Mark done: Order tonic and the good olives"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button><span className="tk-t" aria-hidden="true">Order tonic and the good olives</span>
<div className="tk-row"><span className="dc late"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17" /></svg>2 days late</span><span className="av" aria-hidden="true" style={{background: 'var(--tone-green-bg)', color: 'var(--tone-green-fg)'}}>DQ</span></div>
<div className="tk-row"><span className="pj"><i style={{background: 'var(--lv3-c-7c3aed)'}} />Mara &amp; Finn</span></div></div></div>
</div></div>
<div className={`tkw ${v.bd.c5.w}`} data-card="c5"><div className="tkw-in">
<div className={`tk ${v.bd.c5.c}`} onClick={v.bd.c5.tc}><div className="tk-b"><button type="button" className="tk-ck" tabIndex={v.bd.c5.ti} aria-pressed={v.bd.c5.p} onClick={v.bd.c5.t} aria-label="Mark done: Menu tasting at The Orchard"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button><span className="tk-t" aria-hidden="true">Menu tasting at The Orchard</span>
<span className="att"><span className="att-i"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" /><path d="M14 3v5h5" /></svg></span><span className="att-n">Tasting menu, draft 2</span><span className="att-k">PDF</span></span>
<div className="tk-row"><span className="dc today"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17" /></svg>Today</span><span className="pj"><i style={{background: 'var(--lv3-c-7c3aed)'}} />Mara &amp; Finn</span></div></div>
<div className="prog"><span className="dots5">{v.bd.dots}</span><span className="prog-n">{v.bd.steps}</span><span className="avs" aria-hidden="true"><span className="av" aria-hidden="true" style={{background: 'var(--tone-green-bg)', color: 'var(--tone-green-fg)'}}>DQ</span><span className="av" aria-hidden="true" style={{background: 'var(--tone-teal-bg)', color: 'var(--tone-teal-fg)'}}>AW</span><span className="av more" aria-hidden="true">+2</span></span></div></div>
</div></div>
<div className={`tkw ${v.bd.c6.w}`} data-card="c6"><div className="tkw-in">
<div className={`tk ${v.bd.c6.c}`} onClick={v.bd.c6.tc}><div className="tk-b"><button type="button" className="tk-ck" tabIndex={v.bd.c6.ti} aria-pressed={v.bd.c6.p} onClick={v.bd.c6.t} aria-label="Mark done: Build the Saturday run-sheet"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button><span className="tk-t" aria-hidden="true">Build the Saturday run-sheet</span>
<span className="att"><span className="att-i"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" /><path d="M14 3v5h5" /></svg></span><span className="att-n">Run-sheet v2</span><span className="att-k">DOC</span></span>
<div className="tk-row"><span className="dc"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17" /></svg>Tue</span><span className="pj"><i style={{background: 'var(--lv3-c-7c3aed)'}} />Mara &amp; Finn</span></div></div>
<div className="prog"><span className="dots5"><i className="on" /><i className="on" /><i className="on" /><i /><i /></span>3/8<span className="avs" aria-hidden="true"><span className="av" aria-hidden="true" style={{background: 'var(--tone-teal-bg)', color: 'var(--tone-teal-fg)'}}>AW</span></span></div></div>
</div></div>
<p className="col-more">{v.bd.m1}</p>
</div>
<div className="col">
<div className="col-h"><div className="col-t"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg><b>Waiting</b><span className="n">{v.bd.n2}</span></div>
</div>
<div className={`tkw ${v.bd.c15.w}`} data-card="c15"><div className="tkw-in">
<div className={`tk ${v.bd.c15.c}`} onClick={v.bd.c15.tc}><div className="tk-b"><button type="button" className="tk-ck" tabIndex={v.bd.c15.ti} aria-pressed={v.bd.c15.p} onClick={v.bd.c15.t} aria-label="Mark done: Order tonic and the good olives"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button><span className="tk-t" aria-hidden="true">Order tonic and the good olives</span>
<span className="wait"><svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>Waiting on <b>the wine merchant</b></span>
<div className="tk-row"><span className="dc late"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17" /></svg>2 days late</span><span className="av" aria-hidden="true" style={{background: 'var(--tone-green-bg)', color: 'var(--tone-green-fg)'}}>DQ</span></div>
<div className="tk-row"><span className="pj"><i style={{background: 'var(--lv3-c-7c3aed)'}} />Mara &amp; Finn</span></div></div></div>
</div></div>
<div className={`tkw ${v.bd.c7.w}`} data-card="c7"><div className="tkw-in">
<div className={`tk ${v.bd.c7.c}`} onClick={v.bd.c7.tc}><div className="tk-b"><button type="button" className="tk-ck" tabIndex={v.bd.c7.ti} aria-pressed={v.bd.c7.p} onClick={v.bd.c7.t} aria-label="Mark done: Approve the seating plan"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button><span className="tk-t" aria-hidden="true">Approve the seating plan</span>
<span className="att"><span className="att-i"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" /><path d="M14 3v5h5" /></svg></span><span className="att-n">Seating plan v4</span><span className="att-k">PDF</span></span>
{v.bd.replied ? (<span className="wait bl-replied"><svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="m8.5 12.4 2.4 2.4 4.6-5" /></svg><b>Mara</b> replied</span>) : (<span className="wait"><svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>Waiting on <b>Mara</b></span>)}
<div className="tk-row"><span className="dc"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17" /></svg>Tomorrow</span><span className="av" aria-hidden="true" style={{background: 'var(--tone-teal-bg)', color: 'var(--tone-teal-fg)'}}>AW</span></div>
<div className="tk-row"><span className="pj"><i style={{background: 'var(--lv3-c-7c3aed)'}} />Mara &amp; Finn</span></div></div></div>
</div></div>
<div className={`tkw ${v.bd.c8.w}`} data-card="c8"><div className="tkw-in">
<div className={`tk ${v.bd.c8.c}`} onClick={v.bd.c8.tc}><div className="tk-b"><button type="button" className="tk-ck" tabIndex={v.bd.c8.ti} aria-pressed={v.bd.c8.p} onClick={v.bd.c8.t} aria-label="Mark done: Chase florist deposit"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button><span className="tk-t" aria-hidden="true">Chase florist deposit</span>
<span className="wait"><svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>Waiting on <b>Fern and Furrow</b><span className="dc amber">7 days</span></span>
<div className="tk-row"><span className="dc">Mon</span><span className="pj"><i style={{background: 'var(--lv3-c-7c3aed)'}} />Mara &amp; Finn</span><span className="av" aria-hidden="true" style={{background: 'var(--tone-teal-bg)', color: 'var(--tone-teal-fg)'}}>AW</span></div></div></div>
</div></div>
<div className={`tkw ${v.bd.c9.w}`} data-card="c9"><div className="tkw-in">
<div className={`tk ${v.bd.c9.c}`} onClick={v.bd.c9.tc}><div className="tk-b"><button type="button" className="tk-ck" tabIndex={v.bd.c9.ti} aria-pressed={v.bd.c9.p} onClick={v.bd.c9.t} aria-label="Mark done: Confirm the band's arrival time with The Lindens"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button><span className="tk-t" aria-hidden="true">Confirm the band’s arrival time with The Lindens</span>
<span className="wait"><svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>Waiting on <b>The Lindens</b></span>
<div className="tk-row"><span className="dc">Tue</span><span className="pj"><i style={{background: 'var(--lv3-c-7c3aed)'}} />Mara &amp; Finn</span><span className="av" aria-hidden="true" style={{background: 'var(--tone-amber-bg)', color: 'var(--tone-amber-fg)'}}>NK</span></div></div></div>
</div></div>
<p className="col-more">{v.bd.m2}</p>
</div>
<div className="col">
<div className="col-h"><div className="col-t"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" strokeWidth="2"><circle cx="12" cy="12" r="9" stroke="var(--accent)" /><path d="M12 3a9 9 0 0 1 9 9h-9z" fill="var(--accent)" /></svg><b>To check</b><span className="n">{v.bd.n3}</span></div>
</div>
<div className={`tkw ${v.bd.c13.w}`} data-card="c13"><div className="tkw-in">
<div className={`tk ${v.bd.c13.c}`} onClick={v.bd.c13.tc}><div className="tk-b"><button type="button" className="tk-ck" tabIndex={v.bd.c13.ti} aria-pressed={v.bd.c13.p} onClick={v.bd.c13.t} aria-label="Mark done: Approve the seating plan"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button><span className="tk-t" aria-hidden="true">Approve the seating plan</span>
<span className="att"><span className="att-i"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" /><path d="M14 3v5h5" /></svg></span><span className="att-n">Seating plan v4</span><span className="att-k">PDF</span></span>
<span className="wait bl-replied"><svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="m8.5 12.4 2.4 2.4 4.6-5" /></svg><b>Mara</b> replied</span>
<div className="tk-row"><span className="dc"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17" /></svg>Tomorrow</span><span className="av" aria-hidden="true" style={{background: 'var(--tone-teal-bg)', color: 'var(--tone-teal-fg)'}}>AW</span></div>
<div className="tk-row"><span className="pj"><i style={{background: 'var(--lv3-c-7c3aed)'}} />Mara &amp; Finn</span></div></div></div>
</div></div>
<div className={`tkw ${v.bd.c10.w}`} data-card="c10"><div className="tkw-in">
<div className={`tk ${v.bd.c10.c}`} onClick={v.bd.c10.tc}><div className="tk-b"><button type="button" className="tk-ck" tabIndex={v.bd.c10.ti} aria-pressed={v.bd.c10.p} onClick={v.bd.c10.t} aria-label="Mark done: Sign off the winter menu"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button><span className="tk-t" aria-hidden="true">Sign off the winter menu</span>
<div className="tk-row"><span className="dc late"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17" /></svg>7 days late</span><span className="av" aria-hidden="true" style={{background: 'var(--tone-green-bg)', color: 'var(--tone-green-fg)'}}>DQ</span></div>
<div className="tk-row"><span className="pj"><i style={{background: 'var(--lv3-c-16a34a)'}} />Winter launch</span></div></div></div>
</div></div>
<div className={`tkw ${v.bd.c11.w}`} data-card="c11"><div className="tkw-in">
<div className={`tk ${v.bd.c11.c}`} onClick={v.bd.c11.tc}><div className="tk-b"><button type="button" className="tk-ck" tabIndex={v.bd.c11.ti} aria-pressed={v.bd.c11.p} onClick={v.bd.c11.t} aria-label="Mark done: Approve the brochure copy"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button><span className="tk-t" aria-hidden="true">Approve the brochure copy</span>
<span className="att"><span className="att-i"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" /><path d="M14 3v5h5" /></svg></span><span className="att-n">Winter brochure v2</span><span className="att-k">PDF</span></span>
<div className="tk-row"><span className="dc late"><svg aria-hidden="true" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17" /></svg>1 day late</span><span className="av" aria-hidden="true" style={{background: 'var(--tone-plum-bg)', color: 'var(--tone-plum-fg)'}}>OB</span></div>
<div className="tk-row"><span className="pj"><i style={{background: 'var(--lv3-c-16a34a)'}} />Winter launch</span></div></div></div>
</div></div>
<div className={`tkw ${v.bd.c12.w}`} data-card="c12"><div className="tkw-in">
<div className={`tk ${v.bd.c12.c}`} onClick={v.bd.c12.tc}><div className="tk-b"><button type="button" className="tk-ck" tabIndex={v.bd.c12.ti} aria-pressed={v.bd.c12.p} onClick={v.bd.c12.t} aria-label="Mark done: Lay out the long table for twenty"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></button><span className="tk-t" aria-hidden="true">Lay out the long table for twenty</span>
<div className="tk-row"><span className="dc">Mon</span><span className="pj"><i style={{background: 'var(--lv3-c-7c3aed)'}} />Mara &amp; Finn</span><span className="avs" aria-hidden="true"><span className="av" aria-hidden="true" style={{background: 'var(--tone-amber-bg)', color: 'var(--tone-amber-fg)'}}>NK</span><span className="av" aria-hidden="true" style={{background: 'var(--tone-teal-bg)', color: 'var(--tone-teal-fg)'}}>AW</span></span></div></div></div>
</div></div>
<p className="col-more">{v.bd.m3}</p>
</div>
</div>
</div>
</div>
<div className="sr" role="status">{v.bd.say}</div>
</div>
<p className="win-cap rise d4">A working sample. Tick any card. Nothing here is saved or sent.</p>
</div>
</section>
<WeddingTour />
<GiftScene />
<GiftTimeline />
<VenueMap />
<section className="sec pr-sec" id="pricing" aria-labelledby="price-title" data-reveal="pricing">
<div className="wrap">
<header className="pr-head">
<h2 className="h2 pr-title" id="price-title" data-m="">Pick the plan that fits.</h2>
<p className="sub" data-m="" style={{'--d': '40ms'}}>Planned pricing at launch. Joining the waitlist is free.</p>
</header>
<div className="plans">
<article className={`plan ${v.hiPro}`} aria-labelledby="plan-pro" data-m="window" style={{'--d': '120ms'}}>
<div className="plan-top"><h3 className="plan-name" id="plan-pro">Pro</h3><span className="plan-tag">Two weeks free</span></div>
<p className="plan-price"><b>€12</b><span>/month</span></p>
<p className="plan-desc">For work that keeps moving across projects.</p>
<p className="plan-inc">Includes:</p>
<ul className="plan-list">
<li data-m="" style={{'--d': '400ms'}}>Two weeks free, then €12 a month</li>
<li data-m="" style={{'--d': '440ms'}}>Board, timeline, analytics, files and chat</li>
<li data-m="" style={{'--d': '480ms'}}>Plain English, nothing to set up</li>
<li data-m="" style={{'--d': '520ms'}}>Or €120 a year, two months free</li>
</ul>
<a href="#waitlist" className="btn plan-btn">Join the waitlist</a>
</article>
<article className={`plan plan-feature ${v.hiOrg}`} aria-labelledby="plan-org" data-m="window" style={{'--d': '200ms'}}>
<div className="plan-top"><h3 className="plan-name" id="plan-org">Venues</h3><span className="plan-tag">Wedding venues</span></div>
<p className="plan-price"><b>€125</b><span>/month</span></p>
<p className="plan-desc">Gift an account to every couple you book.</p>
<p className="plan-inc">Includes:</p>
<ul className="plan-list">
<li data-m="" style={{'--d': '480ms'}}>80 accounts to gift, included</li>
<li data-m="" style={{'--d': '520ms'}}>Add more yourself, at a lower price each</li>
<li data-m="" style={{'--d': '560ms'}}>Couples never pay</li>
<li data-m="" style={{'--d': '600ms'}}>You see that they opened it, not what is in it</li>
</ul>
<a href="mailto:hello@signalstudio.ie?subject=Venues" className="btn plan-btn">Ask about Venues</a>
</article>
</div>
</div>
</section>
<PricingEnter />
<section className="sec cl-sec field wl-ink" id="waitlist" aria-labelledby="wl-title" data-reveal="waitlist">
<div className="wrap cl-grid">
<div className="cl-form">
<h2 className="h2" id="wl-title">Join the waitlist.</h2>
<p className="sub">Signal Studio opens in small batches. We email you once, when your access is ready.</p>
{(v.wl.showForm) ? (<>
<form className="wl-form" method="post" noValidate={true} onSubmit={v.wl.submit} aria-busy={v.wl.busy}>
<label htmlFor="wl-email" className="field-l">Email address</label>
<input id="wl-email" name="email" className="wl-input" type="email" placeholder="you@example.ie" autoComplete="email" value={v.wl.email} onChange={v.wl.onEmail} aria-invalid={v.wl.invalid} aria-describedby="wl-msg" />
<input className="hp" type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" data-1p-ignore="true" data-lpignore="true" defaultValue="" />
<div id="wl-msg" className={`field-msg ${v.wl.msgCls}`} aria-live="polite">{v.wl.msg}</div>
<noscript><p className="wl-nojs">Joining needs JavaScript. Or write to <a href="mailto:hello@signalstudio.ie">hello@signalstudio.ie</a> and we will add you.</p></noscript>
<fieldset className="runs" role="radiogroup" aria-labelledby="runs-q">
<legend id="runs-q" aria-hidden="true">What do you run? <span>Optional. It helps us invite you at the right time.</span></legend>
<div className="chips">
{(v.runs).map((r: any, idx: number) => (<React.Fragment key={idx}>
<button type="button" role="radio" className={`chip ${r.cls}`} aria-checked={r.checked} tabIndex={r.ti} onClick={r.pick} onKeyDown={r.key}>{r.label}</button>
</React.Fragment>))}
</div>
</fieldset>
<button type="submit" className={`btn btn-solid wl-btn wl-submit ${v.wl.btnCls}`} aria-disabled={v.wl.busy}><span className="wl-spin" aria-hidden="true" /><span>{v.wl.btnLabel}</span></button>
<p className="wl-privacy">We use your email to tell you when your access is ready, and your answer above to invite you at the right time. <a href="/privacy">Privacy notice</a></p>
</form>
</>) : null}
{(v.wl.done) ? (<>
<div className="wl-done" role="status">
<span className="wl-check" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path className="draw" d="m5 12.5 4.5 4.5L19 7.5" /></svg></span>
<p className="wl-done-t" id="close-done" tabIndex={-1}>You are on the list.</p>
<p className="wl-done-s">We will email <b>{v.wl.email}</b> once, when your access is ready.</p>
<p className="wl-done-s wl-done-org">Run a wedding venue? Write to <a href="mailto:hello@signalstudio.ie">hello@signalstudio.ie</a> and we will reply.</p>
<button type="button" className="btn btn-line btn-sm" onClick={v.wl.reset}>Use a different email</button>
</div>
</>) : null}
</div>
<WaitlistMap />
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
<div className="f4-col"><h2 className="f4-h">Product</h2><ul><li><a href="#venues">For venues</a></li><li><a href="#pricing">Pricing</a></li><li><a href="#waitlist">Join the waitlist</a></li></ul></div>
<div className="f4-col"><h2 className="f4-h">Company</h2><ul><li><a href="mailto:hello@signalstudio.ie" aria-label="Contact: hello@signalstudio.ie">hello@signalstudio.ie</a></li><li><span>Limerick, Ireland</span></li></ul></div>
<div className="f4-col"><h2 className="f4-h">Legal</h2><ul><li><a href="/privacy">Privacy notice</a></li><li><a href="/terms">Terms</a></li></ul></div>
</nav>
</div>
<div className="f4-base">
<p className="f4-legal">© Signal Studio Limited. Registered in Ireland, <span className="nw">CRO 823488</span>.</p>
</div>
</div>
</footer>
<div className={`sticky-cta ${v.stickyCls}`} aria-hidden={v.stickyHidden}><a href="#waitlist" className="btn btn-solid" tabIndex={v.stickyTab}>Join the waitlist</a></div>
</div>
    );
  }
}

export default LandingV3;
