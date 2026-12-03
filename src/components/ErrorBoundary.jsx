import { Component } from "react";
import { LanguageContext } from "../context/language-context";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    if (import.meta.env.DEV) console.error("UI error", error, info);
  }

  render() {
    if (this.state.hasError) {
      return <LanguageContext.Consumer>{({ t }) => (
        <main className="app-loading-screen" role="alert">
          <div className="app-loading-card">
            <div className="app-loading-copy">
              <strong>{t("errors.screenTitle")}</strong>
              <span>{t("errors.screenMessage")}</span>
            </div>
            <button className="btn btn-primary" type="button" onClick={() => window.location.reload()}>
              {t("errors.reload")}
            </button>
          </div>
        </main>
      )}</LanguageContext.Consumer>;
    }
    return this.props.children;
  }
}
