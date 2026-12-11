export function normalizeReviewField(value, limit) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, limit);
}

export function isValidCedula(value) {
  const cedula = String(value || "").replace(/\D/g, "");
  if (!/^\d{10}$/.test(cedula)) return false;
  const province = Number(cedula.slice(0, 2));
  if (province < 1 || province > 24 || Number(cedula[2]) > 5) return false;
  const total = [2, 1, 2, 1, 2, 1, 2, 1, 2].reduce((sum, factor, index) => {
    const product = Number(cedula[index]) * factor;
    return sum + (product >= 10 ? product - 9 : product);
  }, 0);
  return (total % 10 === 0 ? 0 : 10 - total % 10) === Number(cedula[9]);
}

export function buildReviewPayload(form, target, allowedIslands = []) {
  const island = normalizeReviewField(target?.isla || form.isla, 80);
  const payload = {
    nombre: normalizeReviewField(form.nombre, 80),
    cedula: String(form.cedula || "").replace(/\D/g, ""),
    tipoObjetivo: form.tipoObjetivo,
    objetivoId: target?.id || "",
    objetivoNombre: normalizeReviewField(target?.nombre, 120),
    isla: island,
    calificacion: Number(form.calificacion),
    opinion: normalizeReviewField(form.opinion, 600),
  };
  if (!payload.nombre || !isValidCedula(payload.cedula) || !target
    || !["isla", "establecimiento", "atractivo"].includes(payload.tipoObjetivo)
    || (target.tipoObjetivo && target.tipoObjetivo !== payload.tipoObjetivo)
    || !payload.objetivoId || !payload.objetivoNombre || payload.opinion.length < 10
    || !Number.isInteger(payload.calificacion) || payload.calificacion < 1 || payload.calificacion > 5) {
    return { error: "invalid-payload" };
  }
  if (!island || (!target.isla && !allowedIslands.includes(island))) return { error: "missing-island" };
  return { payload };
}
