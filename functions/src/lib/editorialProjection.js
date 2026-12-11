const { submissionEntry } = require("./editorialSubmissions");
const { contentRevision } = require("./publicationHistory");

async function projectEditorSubmission({ db, record }) {
  const ownerDocument = db.collection("editorSubmissions").doc(record.ownerUid).collection("submissions").doc(record.pendingId);
  const adminDocument = db.collection("adminSubmissionIndex").doc(record.pendingId);
  const value = submissionEntry(record);
  await db.runTransaction(async (transaction) => {
    const [owner, index] = await Promise.all([transaction.get(ownerDocument), transaction.get(adminDocument)]);
    // A redelivered old event must not roll back either view. A missing view
    // can be repaired from the newer protected server view in this transaction.
    let latest = value;
    for (const snapshot of [owner, index]) {
      if (snapshot.exists && Number(snapshot.data().receiptRevision || 0) > latest.receiptRevision) latest = snapshot.data();
    }
    for (const [document, snapshot] of [[ownerDocument, owner], [adminDocument, index]]) {
      if (!snapshot.exists || contentRevision(snapshot.data()) !== contentRevision(latest)) transaction.set(document, latest);
    }
  });
}

module.exports = { projectEditorSubmission };
