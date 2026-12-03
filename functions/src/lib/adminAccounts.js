const { HttpsError } = require("firebase-functions/v2/https");
const { ROLE_ADMIN } = require("./adminAuth");

async function updateUserAccessProfile({ db, authService, uid, authUser, publicData, privateData }) {
  const publicRef = db.collection("usersPublic").doc(uid);
  await db.runTransaction(async (transaction) => {
    const currentSnapshot = await transaction.get(publicRef);
    const current = currentSnapshot.exists ? currentSnapshot.data() : {};
    const removesAccess = publicData.active === false
      || (publicData.role !== undefined && publicData.role !== ROLE_ADMIN);
    if (removesAccess && current.role === ROLE_ADMIN && current.active === true
      && authUser.emailVerified === true && !authUser.disabled) {
      // Reading the candidate profiles and updating the target in the same
      // transaction serializes competing removals. Claims can be bootstrapped,
      // so viability depends on the actual Auth account and public profile.
      const candidates = await transaction.get(db.collection("usersPublic")
        .where("role", "==", ROLE_ADMIN).where("active", "==", true));
      const otherProfiles = candidates.docs.filter((entry) => entry.id !== uid);
      const accounts = await Promise.all(otherProfiles.map(async (entry) => {
        try { return await authService.getUser(entry.id); }
        catch (error) {
          if (error.code === "auth/user-not-found") return null;
          throw error;
        }
      }));
      if (!accounts.some((account) => account?.emailVerified === true && !account.disabled)) {
        throw new HttpsError("failed-precondition", "No puedes quitar o desactivar el último administrador con correo verificado y cuenta activa.");
      }
    }
    transaction.set(publicRef, publicData, { merge: true });
    if (privateData) {
      transaction.set(db.collection("usersPrivate").doc(uid), privateData, { merge: true });
    }
  });
}

module.exports = { updateUserAccessProfile };
