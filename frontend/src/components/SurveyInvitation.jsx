import React from "../vendor/react.js";
import { r as Link } from "../vendor/react-vendor-Dn9scbJl.js";
import { dismissSurveyInvitation, shouldInviteToSurvey, surveySectionId } from "../lib/visitorPreferences.js";
import "../styles/survey-invitation.css";

const copy = {
  es: {
    question: "¿Cómo fue", accent: "tu visita?",
    description: "Tu opinión nos ayuda a mejorar Promoweapp.",
    document: "Ten a mano tu cédula o pasaporte.",
    open: "Ir a la encuesta", skip: "Seguir navegando", close: "Cerrar invitación",
  },
  en: {
    question: "How was", accent: "your visit?",
    description: "Your feedback helps us improve Promoweapp.",
    document: "Have your ID card or passport handy.",
    open: "Take the survey", skip: "Keep browsing", close: "Close invitation",
  },
  pt: {
    question: "Como foi", accent: "sua visita?",
    description: "Sua opinião nos ajuda a melhorar o Promoweapp.",
    document: "Tenha sua identidade ou passaporte em mãos.",
    open: "Ir para a pesquisa", skip: "Continuar navegando", close: "Fechar convite",
  },
};

export default function SurveyInvitation({ language }) {
  const text = copy[language] || copy.es;
  const dialog = React.useRef(null);
  const title = React.useRef(null);
  const [visible, setVisible] = React.useState(shouldInviteToSurvey);

  React.useLayoutEffect(() => {
    const element = dialog.current;
    if (!element?.showModal) return;
    element.showModal();
    title.current.focus({ preventScroll: true });
    return () => element.close();
  }, [visible]);

  if (!visible) return null;

  function dismiss() {
    dismissSurveyInvitation();
    setVisible(false);
  }

  return (
    <dialog ref={dialog} className="survey-invitation" aria-labelledby="survey-invite-title"
      aria-describedby="survey-invite-description survey-invite-document" onCancel={dismiss}
      onClick={event => { if (event.target === event.currentTarget) dismiss(); }}>
      <div className="survey-invitation-body">
        <div className="survey-invitation-coast" aria-hidden="true">
          <img src="/hero1.png" width="640" height="640" alt="" />
          <svg viewBox="0 0 400 400" preserveAspectRatio="none" focusable="false">
            <g>
              <path fill="var(--ocean)" fillOpacity=".8" d="M0 32C124 670 267 -224 400 177V400H0Z" />
              <path fill="var(--gold)" d="M0 185C116 720 268 -206 400 96V400H0Z" />
              <path fill="var(--navy)" d="M0 212C142 692 263 -151 400 127V400H0Z" />
            </g>
          </svg>
        </div>
        <div className="survey-invitation-content">
          <h2 id="survey-invite-title" ref={title} tabIndex={-1}>
            {text.question} <span>{text.accent}</span>
          </h2>
          <p id="survey-invite-description">{text.description}</p>
          <p id="survey-invite-document">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="2" y="4.5" width="20" height="15" rx="2.5" />
              <circle cx="8" cy="10.5" r="2" />
              <path d="M5 16c.9-2.6 5.1-2.6 6 0m3-6h5m-5 4h4" />
            </svg>
            {text.document}
          </p>
          <Link className="btn survey-invitation-link" to={`#${surveySectionId}`} onClick={dismiss}>
            {text.open}
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 12h18m-7-7 7 7-7 7" />
            </svg>
          </Link>
          <button className="survey-invitation-skip" type="button" onClick={dismiss}>{text.skip}</button>
        </div>
        <button className="survey-invitation-close" type="button" aria-label={text.close} onClick={dismiss}>
          <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2"
            strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M6 18L18 6" /></svg>
        </button>
      </div>
    </dialog>
  );
}
