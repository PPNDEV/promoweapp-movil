import { r as interop } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import { m as loadReact } from "../vendor/react-vendor-Dn9scbJl.js";
import {
  f as CheckIcon,
  n as ArrowIcon,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import { useLanguage } from "../recovered/App.jsx";
const React = interop(loadReact(), 1);
const languages = [
  { code: "es", label: "Español" },
  { code: "en", label: "English" },
  { code: "pt", label: "Português" },
];

export default function AuthLanguageControl() {
  const { language, setLanguage } = useLanguage();
  const [open, setOpen] = React.useState(false);
  const root = React.useRef(null),
    trigger = React.useRef(null),
    menu = React.useRef(null);
  const menuId = React.useId();
  const current =
    languages.find((item) => item.code === language) || languages[0];
  const label =
    { es: "Cambiar idioma", en: "Change language", pt: "Mudar idioma" }[
      language
    ] || "Cambiar idioma";
  React.useEffect(() => {
    if (!open) return;
    menu.current?.querySelector('[aria-checked="true"]')?.focus();
    const outside = (event) => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  return (
    <div
      className="auth-language"
      ref={root}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          close();
          return;
        }
        if (event.key === "Tab" && open) {
          setOpen(false);
          trigger.current?.focus();
          return;
        }
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key))
          return;
        event.preventDefault();
        if (!open) {
          setOpen(true);
          return;
        }
        const options = Array.from(
          menu.current?.querySelectorAll('[role="menuitemradio"]') || [],
        );
        const index = options.indexOf(document.activeElement);
        const next =
          event.key === "Home"
            ? 0
            : event.key === "End"
              ? options.length - 1
              : (index +
                  (event.key === "ArrowDown" ? 1 : -1) +
                  options.length) %
                options.length;
        options[next]?.focus();
      }}
    >
      <button
        ref={trigger}
        className="auth-language-trigger"
        type="button"
        aria-label={label + ": " + current.label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <span lang={current.code}>{current.label}</span>
        <ArrowIcon aria-hidden="true" />
      </button>
      {open && (
        <div
          ref={menu}
          id={menuId}
          className="auth-language-menu"
          role="menu"
          aria-label={label}
        >
          {languages.map((item) => (
            <button
              key={item.code}
              type="button"
              role="menuitemradio"
              tabIndex={-1}
              aria-checked={item.code === language}
              lang={item.code}
              onClick={() => {
                setLanguage(item.code);
                close();
              }}
            >
              <span>{item.label}</span>
              {item.code === language && (
                <CheckIcon
                  className="auth-language-selected"
                  aria-hidden="true"
                />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
