"use client";
/**
 * Find your square: one field for a county or a postcode area. Hand-placed, not from the canvas port.
 * Keep this file when re-porting.
 *
 * Plan: landing-review/build/06-venue-map.md, section 4, and 08-waitlist.md (the compact field under the
 * waitlist's chips). The ARIA combobox pattern: an input with role="combobox", a listbox of at most eight
 * options, the arrow keys to move, Enter to choose, Escape to close (and to clear, once closed). The list
 * opens upward where there is no room below. The areas, the search and the chosen area are area.ts.
 *
 *   <FindSquare id="rc-find" label="Find your venue's county or postcode area" value={area} onChoose={setArea} />
 */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent, type KeyboardEvent } from "react";
import "./find-your-square.css";
import { findAreas, getArea, subscribeArea, type Match } from "./area";


/** The chosen area, for a component: re-renders when any part of the page chooses one. */
export function useArea(): string | null {
  return useSyncExternalStore(subscribeArea, getArea, () => null);
}

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Props = {
  id: string;
  label: string;
  hint?: string;
  placeholder?: string;
  value: string | null;
  onChoose: (name: string) => void;
  compact?: boolean;
  className?: string;
  /** Put the caret in the field once it is drawn (the waitlist's "Change"). */
  focusOnMount?: boolean;
};

export function FindSquare({ id, label, hint, placeholder = "Start typing, for example Kerry or BT", value, onChoose, compact = false, className = "", focusOnMount = false }: Props) {
  const listId = useId().replace(/:/g, "") + "-list";
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(value ?? "");
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [active, setActive] = useState(-1);
  const options: Match[] = useMemo(() => findAreas(text), [text]);

  // a choice made elsewhere (the map, the other field) shows here
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setText(value ?? "");
  }

  useEffect(() => {
    if (focusOnMount) input.current?.focus({ preventScroll: true });
  }, [focusOnMount]);

  // open upward where the list would run off the bottom of the screen (or under the phone's waitlist bar)
  useIso(() => {
    if (!open || !input.current) return;
    const r = input.current.getBoundingClientRect();
    const need = Math.min(options.length || 1, 8) * 44 + 24;
    const below = window.innerHeight - r.bottom - (window.innerWidth <= 760 ? 88 : 16);
    setUp(below < need && r.top - 80 > below);
  }, [open, options.length]);

  const choose = (m: Match | undefined) => {
    if (!m) return;
    setText(m.area.name);
    setOpen(false);
    setActive(-1);
    onChoose(m.area.name);
  };
  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);
    setOpen(!!e.target.value.trim());
    setActive(-1);
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const n = options.length;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActive(n ? 0 : -1);
      } else if (n) setActive((a) => (a + 1) % n);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (open && n) setActive((a) => (a <= 0 ? n - 1 : a - 1));
    } else if (e.key === "Enter") {
      if (open && n) {
        e.preventDefault();
        choose(options[active >= 0 ? active : 0]);
      }
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
        setActive(-1);
      } else if (text) {
        e.preventDefault();
        setText("");
      }
    } else if (e.key === "Tab" && open) {
      setOpen(false);
    }
  };

  const showList = open && !!text.trim();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={`fy${compact ? " is-compact" : ""}${up ? " is-up" : ""} ${className}`}>
      <label className="fy-l" htmlFor={id}>
        {label}
      </label>
      {hint ? (
        <p className="fy-hint" id={hintId}>
          {hint}
        </p>
      ) : null}
      <div className="fy-box">
        <svg className="fy-ic" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <rect x="2" y="2" width="5" height="5" rx="1.2" />
          <rect x="9" y="2" width="5" height="5" rx="1.2" />
          <rect x="2" y="9" width="5" height="5" rx="1.2" />
          <rect className="fy-ic-on" x="9" y="9" width="5" height="5" rx="1.2" />
        </svg>
        <input
          ref={input}
          id={id}
          className="fy-in"
          type="text"
          role="combobox"
          autoComplete="off"
          autoCapitalize="words"
          spellCheck={false}
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-describedby={hintId}
          aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
          placeholder={placeholder}
          value={text}
          onChange={onChange}
          onKeyDown={onKey}
          onFocus={() => text.trim() && text !== value && setOpen(true)}
          onBlur={() => setOpen(false)}
        />
        <ul className="fy-list" id={listId} role="listbox" aria-label={label} hidden={!showList}>
          {options.map((m, i) => (
            <li
              key={m.area.name}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              className={`fy-opt${i === active ? " is-active" : ""}`}
              // keep focus in the field: the choice happens on press, before the field's blur closes the list
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(m)}
              onPointerEnter={() => setActive(i)}
            >
              <span className="fy-name">{m.area.name}</span>
              <span className="fy-tip">{m.hint}</span>
            </li>
          ))}
          {showList && options.length === 0 ? (
            <li className="fy-none" role="presentation">
              No county or postcode area by that name. Try a county, or the first letters of a postcode.
            </li>
          ) : null}
        </ul>
      </div>
    </div>
  );
}
