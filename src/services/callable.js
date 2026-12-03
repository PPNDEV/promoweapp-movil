export async function callFirebaseFunction(name, payload) {
  const [{ httpsCallable }, { functions }] = await Promise.all([
    import("firebase/functions"),
    import("./firebaseFunctions"),
  ]);

  return httpsCallable(functions, name)(payload);
}
