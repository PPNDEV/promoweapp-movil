import React from "../vendor/react.js";
import { r as Link } from "../vendor/react-vendor-Dn9scbJl.js";
import { r as ArrowRight } from "../vendor/ui-vendor-C4Gx9-_f.js";
import { dismissSurveyInvitation, shouldInviteToSurvey, surveySectionId } from "../lib/visitorPreferences.js";
import "../styles/survey-invitation.css";

const copy = {
  es: {
    question: "¿Qué te parece",
    description: "Cuéntanos cómo fue tu visita. Para responder la encuesta, ten a mano tu cédula o pasaporte.",
    open: "Ir a la encuesta", skip: "Seguir navegando", close: "Cerrar invitación",
  },
  en: {
    question: "What do you think of",
    description: "Tell us about your visit. Have your ID card or passport handy to take the survey.",
    open: "Take the survey", skip: "Keep browsing", close: "Close invitation",
  },
  pt: {
    question: "O que achou do",
    description: "Conte como foi sua visita. Tenha em mãos sua identidade ou passaporte para responder à pesquisa.",
    open: "Ir para a pesquisa", skip: "Continuar navegando", close: "Fechar convite",
  },
};

export default function SurveyInvitation({ language }) {
  const text = copy[language] || copy.es;
  const dialog = React.useRef(null);
  const [visible, setVisible] = React.useState(shouldInviteToSurvey);

  React.useLayoutEffect(() => {
    const element = dialog.current;
    if (!element?.showModal) return;
    element.showModal();
    return () => element.close();
  }, [visible]);

  if (!visible) return null;

  function dismiss() {
    dismissSurveyInvitation();
    setVisible(false);
  }

  return (
    <dialog ref={dialog} className="survey-invitation" aria-labelledby="survey-invite-title"
      aria-describedby="survey-invite-description" onCancel={dismiss}
      onClick={event => { if (event.target === event.currentTarget) dismiss(); }}>
      <div className="survey-invitation-body">
        <h2 id="survey-invite-title">{text.question} <span>Promoweapp?</span></h2>
        <p id="survey-invite-description">{text.description}</p>
        <Link className="btn survey-invitation-link" to={`#${surveySectionId}`} onClick={dismiss}>
          {text.open}
          <ArrowRight className="inline-icon" aria-hidden="true" />
        </Link>
        <button className="survey-invitation-skip" type="button" onClick={dismiss}>{text.skip}</button>
        <button className="survey-invitation-close" type="button" aria-label={text.close} onClick={dismiss}>
          <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2"
            strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M6 18L18 6" /></svg>
        </button>
      </div>
    </dialog>
  );
}
