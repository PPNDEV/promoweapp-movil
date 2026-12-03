import React from "../vendor/react.js";
import { nextEnabledOption, matchOption } from "../lib/selectNavigation.js";
import "../styles/controls.css";

const textOf = children => React.Children.toArray(children).map(child => typeof child === "object" ? textOf(child.props?.children) : String(child)).join("");

// Keep the native value/validation contract while rendering the entire menu in
// the portal's visual language. The Popover API escapes table/modal clipping.
export default function PromoSelect({ children, value, defaultValue, onChange, id, name, disabled, required, autoFocus, className = "", onBlur, onFocus, ...props }) {
  const generatedId = React.useId();
  const triggerId = id || `promo-select-${generatedId}`;
  const listId = `${triggerId}-options`;
  const options = React.Children.toArray(children).filter(child => React.isValidElement(child) && child.type === "option").map(child => ({
    value: String(child.props.value ?? textOf(child.props.children)),
    label: textOf(child.props.children),
    disabled: !!child.props.disabled,
  }));
  const [localValue, setLocalValue] = React.useState(defaultValue ?? options.find(option => !option.disabled)?.value ?? "");
  const currentValue = String(value ?? localValue);
  const selected = options.findIndex(option => option.value === currentValue);
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(selected);
  const [invalid, setInvalid] = React.useState(false);
  const [position, setPosition] = React.useState({});
  const root = React.useRef(null), trigger = React.useRef(null), menu = React.useRef(null), native = React.useRef(null);
  const typeahead = React.useRef({ text: "", time: 0 });
  const close = () => setOpen(false);
  const isDisabled = () => disabled || native.current?.matches(":disabled");
  const openMenu = index => {
    if (isDisabled()) return;
    setActive(index >= 0 && !options[index]?.disabled ? index : nextEnabledOption(options, -1, 1));
    setOpen(true);
  };
  const choose = index => {
    if (index < 0 || !options[index] || options[index].disabled || isDisabled()) return;
    const next = options[index].value;
    setLocalValue(next);
    setInvalid(false);
    if (next !== currentValue) {
      native.current.value = next;
      native.current.dispatchEvent(new Event("change", { bubbles: true }));
    }
    close();
    trigger.current?.focus();
  };
  React.useEffect(() => {
    if (disabled) close();
  }, [disabled]);
  React.useEffect(() => {
    const form = native.current?.form;
    const reset = () => { close(); setInvalid(false); setLocalValue(defaultValue ?? options[0]?.value ?? ""); };
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [defaultValue]);
  React.useLayoutEffect(() => {
    if (!open || !menu.current) return;
    const popup = menu.current;
    const place = () => {
      const rect = trigger.current.getBoundingClientRect();
      const width = Math.min(Math.max(rect.width, 210), window.innerWidth - 24);
      const below = window.innerHeight - rect.bottom - 12;
      const above = rect.top - 12;
      const up = below < Math.min(260, options.length * 44 + 16) && above > below;
      setPosition({ left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)), width,
        top: up ? "auto" : rect.bottom + 7, bottom: up ? window.innerHeight - rect.top + 7 : "auto",
        maxHeight: Math.max(80, Math.min(328, up ? above - 7 : below - 7)) });
    };
    place();
    popup.showPopover?.();
    const outside = event => {
      if (!root.current?.contains(event.target)) close();
    };
    const scroll = event => { if (!popup.contains(event.target)) close(); };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", close);
    document.addEventListener("scroll", scroll, true);
    return () => {
      if (popup.matches(":popover-open")) popup.hidePopover?.();
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", close);
      document.removeEventListener("scroll", scroll, true);
    };
  }, [open]);
  React.useEffect(() => {
    if (open && active >= 0) menu.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);
  return (
    <div className={`promo-select ${className}${open ? " is-open" : ""}${invalid ? " is-invalid" : ""}`} ref={root}>
      <button {...props} ref={trigger} id={triggerId} type="button" className="promo-select-trigger" role="combobox" aria-haspopup="listbox"
        aria-expanded={open} aria-controls={open ? listId : undefined} aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        aria-required={required || undefined} aria-invalid={invalid || props["aria-invalid"] || undefined} disabled={disabled} autoFocus={autoFocus}
        aria-describedby={[props["aria-describedby"], invalid && `${listId}-error`].filter(Boolean).join(" ") || undefined}
        onFocus={onFocus} onBlur={event => { if (!root.current?.contains(event.relatedTarget)) close(); onBlur?.(event); }}
        onClick={() => open ? close() : openMenu(selected)}
        onKeyDown={event => {
          if (isDisabled()) return;
          if (event.key === "Escape" && open) { event.preventDefault(); event.stopPropagation(); close(); return; }
          if (event.key === "Tab") { close(); return; }
          if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
            event.preventDefault();
            const direction = event.key === "ArrowUp" || event.key === "End" ? -1 : 1;
            const from = event.key === "Home" ? -1 : event.key === "End" ? options.length : open ? active : selected;
            const next = nextEnabledOption(options, from, direction);
            if (open) setActive(next); else openMenu(event.key === "Home" || event.key === "End" ? next : selected >= 0 ? selected : next);
            return;
          }
          if (event.key === "Enter" || (event.key === " " && (!typeahead.current.text || Date.now() - typeahead.current.time > 700))) {
            event.preventDefault(); if (open) choose(active); else openMenu(selected); return;
          }
          if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
            event.preventDefault();
            const now = Date.now();
            const previous = now - typeahead.current.time < 700 ? typeahead.current.text : "";
            const query = previous.length === 1 && previous === event.key ? event.key : previous + event.key;
            typeahead.current = { text: query, time: now };
            const next = matchOption(options, query, query.length === 1 ? active : -1);
            if (next >= 0) { if (open) setActive(next); else openMenu(next); }
          }
        }}>
        <span className={`promo-select-value${!currentValue ? " is-placeholder" : ""}`}>{options[selected]?.label || options[0]?.label || "—"}</span>
        <svg className="promo-select-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
      </button>
      <select ref={native} className="promo-select-native" value={currentValue} name={name} disabled={disabled} required={required} tabIndex={-1} aria-hidden="true"
        onChange={event => { setLocalValue(event.target.value); setInvalid(false); onChange?.(event); }}
        onInvalid={event => { event.preventDefault(); setInvalid(true); trigger.current?.focus(); }}>
        {children}
      </select>
      {open && <div ref={menu} id={listId} className="promo-select-menu" role="listbox" popover="manual" style={position}
        aria-label={props["aria-label"]} aria-labelledby={props["aria-label"] ? undefined : triggerId}>
        {options.map((option, index) => <div key={`${option.value}-${index}`} id={`${listId}-${index}`} role="option" data-index={index}
          aria-selected={index === selected} aria-disabled={option.disabled || undefined}
          className={`promo-select-option${index === active ? " is-active" : ""}`}
          onPointerMove={() => !option.disabled && setActive(index)}
          onPointerDown={event => event.preventDefault()} onClick={event => { event.preventDefault(); event.stopPropagation(); choose(index); }}>
          <span>{option.label}</span>{index === selected && <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>}
        </div>)}
      </div>}
      {invalid && <span className="promo-select-error" id={`${listId}-error`} role="alert">{{ en: "Choose an option.", pt: "Selecione uma opção." }[document.documentElement.lang] || "Selecciona una opción."}</span>}
    </div>
  );
}
