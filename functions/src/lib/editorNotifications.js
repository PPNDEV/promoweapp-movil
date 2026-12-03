const admin = require("firebase-admin");
const { FieldValue } = require("firebase-admin/firestore");
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { defineSecret } = require("firebase-functions/params");
const logger = require("firebase-functions/logger");

function editorMail(kind, to) {
  const recipients = (Array.isArray(to) ? to : [to]).filter(value => typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
  if (!recipients.length) return null;
  const activation = kind === "editor-activated";
  return {
    kind, to: recipients, status: "queued", attempts: 0,
    subject: activation ? "Tu cuenta de editor de Promowebapp está activa" : "Nueva solicitud de editor en Promowebapp",
    text: activation
      ? "Tu solicitud fue aprobada. Ya puedes iniciar sesión y enviar publicaciones para revisión en https://promoweapp.web.app/login o en la app Promowebapp."
      : "Hay una nueva solicitud de editor pendiente de validación. Revísala desde el panel de Promowebapp.",
    createdAt: FieldValue.serverTimestamp(),
  };
}

function createEditorNotificationDelivery() {
  const mailApiKey = defineSecret("MAIL_API_KEY");
  return onDocumentCreated({
    document: "notificationOutbox/{messageId}", region: "us-central1", retry: true,
    secrets: [mailApiKey], timeoutSeconds: 60,
  }, event => deliverNotification(event, mailApiKey));
}

async function deliverNotification(event, mailApiKey) {
  const ref = event.data.ref;
  const isDemo = process.env.FUNCTIONS_EMULATOR === "true" && process.env.GCLOUD_PROJECT === "demo-promoweapp";
  if (isDemo) {
    // A transport simulation is recorded explicitly; it is never mail delivery.
    await ref.update({ status: "simulated", simulatedAt: FieldValue.serverTimestamp() });
    return;
  }
  const secret = process.env.MAIL_API_KEY || mailApiKey.value();
  const from = process.env.MAIL_FROM;
  if (!secret || !from) {
    await ref.update({ status: "pending_configuration", errorCode: "mail-not-configured" });
    return;
  }
  const message = await admin.firestore().runTransaction(async transaction => {
    const snap = await transaction.get(ref);
    const current = snap.data();
    if (["accepted", "failed"].includes(current.status)) return null;
    // The provider retains idempotency keys for 24 hours. Never retry an
    // uncertain provider request outside that window without human review.
    if (current.firstAttemptAt && Date.now() - current.firstAttemptAt >= 23 * 60 * 60 * 1000) {
      transaction.update(ref, { status: "requires_review", errorCode: "mail-idempotency-window-expired" });
      return null;
    }
    if (current.leaseUntil > Date.now()) throw new Error("mail-lease-active");
    if (Number(current.attempts || 0) >= 5) {
      transaction.update(ref, { status: "failed", errorCode: "mail-attempts-exhausted" });
      return null;
    }
    transaction.update(ref, { status: "sending", attempts: Number(current.attempts || 0) + 1,
      firstAttemptAt: current.firstAttemptAt || Date.now(), leaseUntil: Date.now() + 60000 });
    return current;
  });
  if (!message) return;
  try {
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(15000),
      headers: { authorization: `Bearer ${secret}`, "content-type": "application/json", "Idempotency-Key": `promoweapp-${event.params.messageId}` },
      body: JSON.stringify({ from, to: message.to, subject: message.subject, text: message.text }),
    });
    if (!result.ok) throw new Error("mail-provider-rejected");
    const receipt = await result.json();
    await ref.update({ status: "accepted", providerMessageId: String(receipt.id || ""), acceptedAt: FieldValue.serverTimestamp(), leaseUntil: 0 });
    logger.info("editor notification accepted", { code: "mail-provider-accepted", messageId: event.params.messageId });
  } catch {
    await ref.update({ status: "queued", leaseUntil: 0, errorCode: "mail-provider-unavailable" });
    logger.warn("editor notification retry", { code: "mail-provider-unavailable", messageId: event.params.messageId });
    throw new Error("mail-provider-unavailable");
  }
}

module.exports = { editorMail, createEditorNotificationDelivery };
