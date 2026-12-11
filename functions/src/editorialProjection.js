const admin = require("firebase-admin");
const { onValueWritten } = require("firebase-functions/v2/database");
const { getRtdb } = require("./lib/rtdb");
const { projectEditorSubmission } = require("./lib/editorialProjection");

// RTDB is authoritative. This retryable projection supplies the Firestore
// realtime owner view without granting clients read access to the RTDB root.
exports.editorSubmissionProjection = onValueWritten({
  ref: "/contentSubmissions/{ownerUid}/{pendingId}", region: "us-central1", retry: true,
}, async (event) => {
  const { ownerUid, pendingId } = event.params;
  const snapshot = await getRtdb(admin).ref(`contentSubmissions/${ownerUid}/${pendingId}`).get();
  const record = snapshot.val();
  if (!record) {
    const firestore = admin.firestore();
    const batch = firestore.batch();
    batch.delete(firestore.collection("editorSubmissions").doc(ownerUid).collection("submissions").doc(pendingId));
    batch.delete(firestore.collection("adminSubmissionIndex").doc(pendingId));
    await batch.commit();
    return;
  }
  await projectEditorSubmission({ db: admin.firestore(), record });
});
