// Reporte GENERAL de encuestas de satisfacción en PDF, con identidad de marca
// (escudo, paleta ocean/gold), tarjetas de resumen, promedio por dimensión,
// distribución de puntuaciones y tabla de respuestas.
//
// El PDF individual por encuesta lo genera AdminEncuestas.jsx; este módulo
// aporta únicamente el reporte agregado. jsPDF se importa de forma dinámica
// para no cargar la librería hasta que se descarga un reporte.

// ---------------------------------------------------------------------------
// Paleta de marca de Promoweapp en RGB.
// ---------------------------------------------------------------------------
const OCEAN = [10, 126, 164];
const OCEAN_DARK = [8, 95, 122];
const OCEAN_DARKER = [6, 74, 95];
const GOLD = [232, 167, 51];
const GOLD_DARK = [196, 138, 32];
const INK = [15, 33, 55];
const SLATE = [71, 85, 105];
const LIGHT = [244, 247, 250];
const TRACK = [228, 235, 241];
const BORDER = [214, 224, 233];
const WHITE = [255, 255, 255];

// A4 en milímetros (unidad por defecto de jsPDF).
const PAGE = { W: 210, H: 297, margin: 16 };

const VISITOR_TYPE_LABELS = {
  local: "Local",
  nacional: "Nacional",
  extranjero: "Extranjero",
};

// Logo institucional embebido como data URL (se cachea entre descargas).
let crestCache;
async function loadCrest() {
  if (crestCache !== undefined) return crestCache;
  try {
    const url = `${import.meta.env.BASE_URL}escudo-vector-02-247x300.png`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("crest-unavailable");
    const blob = await response.blob();
    crestCache = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch {
    crestCache = null;
  }
  return crestCache;
}

// ---------------------------------------------------------------------------
// Helpers de color / texto.
// ---------------------------------------------------------------------------
const setFill = (pdf, c) => pdf.setFillColor(c[0], c[1], c[2]);
const setText = (pdf, c) => pdf.setTextColor(c[0], c[1], c[2]);
const setDraw = (pdf, c) => pdf.setDrawColor(c[0], c[1], c[2]);

function formatDateShort(date) {
  if (!date) return "—";
  return date.toLocaleDateString("es-EC", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function round1(value) {
  const n = Number(value) || 0;
  return n ? Math.round(n * 10) / 10 : 0;
}

function truncate(pdf, text, maxWidth) {
  const value = String(text ?? "").trim();
  if (!value) return "—";
  if (pdf.getTextWidth(value) <= maxWidth) return value;
  let clipped = value;
  while (clipped.length > 1 && pdf.getTextWidth(`${clipped}…`) > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped}…`;
}

// Estrella vectorial de 5 puntas (para la distribución de puntuaciones).
function drawStar(pdf, cx, cy, radius, color) {
  const points = [];
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? radius : radius * 0.44;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    points.push([cx + r * Math.cos(angle), cy + r * Math.sin(angle)]);
  }
  const segments = [];
  for (let i = 1; i < points.length; i += 1) {
    segments.push([
      points[i][0] - points[i - 1][0],
      points[i][1] - points[i - 1][1],
    ]);
  }
  setFill(pdf, color);
  pdf.lines(segments, points[0][0], points[0][1], [1, 1], "F", true);
}

// ---------------------------------------------------------------------------
// Bloques reutilizables.
// ---------------------------------------------------------------------------
async function drawHeader(pdf, title, subtitle) {
  const { W, margin } = PAGE;
  const crest = await loadCrest();
  const bandH = 32;

  setFill(pdf, OCEAN_DARKER);
  pdf.rect(0, 0, W, bandH, "F");
  setFill(pdf, OCEAN);
  pdf.rect(0, 0, W, bandH - 7, "F");
  setFill(pdf, GOLD);
  pdf.rect(0, bandH, W, 1.8, "F");

  let textX = margin;
  if (crest) {
    const cw = 14.8;
    const ch = 18;
    setFill(pdf, WHITE);
    pdf.roundedRect(margin - 1.6, 6, cw + 3.2, ch + 2, 2, 2, "F");
    pdf.addImage(crest, "PNG", margin, 7, cw, ch);
    textX = margin + cw + 6;
  }

  setText(pdf, WHITE);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(15);
  pdf.text(title, textX, 14.5);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9.5);
  setText(pdf, [214, 238, 248]);
  pdf.text(subtitle, textX, 21);
  pdf.setFontSize(7.5);
  setText(pdf, [176, 210, 227]);
  pdf.text("Promoweapp · El Oro, Ecuador", textX, 26.5);

  setText(pdf, WHITE);
  pdf.setFontSize(7.5);
  pdf.text(`Generado: ${new Date().toLocaleString("es-EC")}`, W - margin, 11, {
    align: "right",
  });

  return bandH + 12;
}

function drawFooter(pdf, rightText) {
  const { W, H, margin } = PAGE;
  setDraw(pdf, BORDER);
  pdf.setLineWidth(0.3);
  pdf.line(margin, H - 15, W - margin, H - 15);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(7.5);
  setText(pdf, SLATE);
  pdf.text(
    "Generado por Promoweapp · El Oro, Ecuador",
    margin,
    H - 10,
  );
  if (rightText) {
    pdf.text(String(rightText), W - margin, H - 10, { align: "right" });
  }
}

function sectionHeader(pdf, text, x, y, w) {
  setFill(pdf, OCEAN);
  pdf.rect(x, y - 3.6, 3, 5, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  setText(pdf, OCEAN_DARK);
  pdf.text(text, x + 5, y);
  const textWidth = pdf.getTextWidth(text);
  setDraw(pdf, BORDER);
  pdf.setLineWidth(0.3);
  pdf.line(x + 5 + textWidth + 4, y - 1.1, x + w, y - 1.1);
  return y + 7;
}

function drawRatingBar(pdf, label, value, x, y, w) {
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9.5);
  setText(pdf, INK);
  pdf.text(label, x, y);

  const barX = x + 58;
  const valLabelW = 13;
  const barW = w - 58 - valLabelW;
  const barH = 4.6;
  const barY = y - 3.4;

  setFill(pdf, TRACK);
  pdf.roundedRect(barX, barY, barW, barH, 2.3, 2.3, "F");
  const ratio = Math.max(0, Math.min(1, (Number(value) || 0) / 5));
  if (ratio > 0) {
    setFill(pdf, GOLD);
    pdf.roundedRect(barX, barY, Math.max(barW * ratio, barH), barH, 2.3, 2.3, "F");
  }

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9.5);
  setText(pdf, GOLD_DARK);
  pdf.text(value ? `${value}/5` : "—", x + w, y, { align: "right" });
  return y + 8;
}

function drawStatCards(pdf, cards, x, y, w) {
  const gap = 6;
  const cardW = (w - gap * (cards.length - 1)) / cards.length;
  const cardH = 24;
  cards.forEach((card, index) => {
    const cardX = x + index * (cardW + gap);
    setFill(pdf, LIGHT);
    setDraw(pdf, BORDER);
    pdf.setLineWidth(0.3);
    pdf.roundedRect(cardX, y, cardW, cardH, 3, 3, "FD");
    setFill(pdf, card.accent || OCEAN);
    pdf.roundedRect(cardX, y, cardW, 2.6, 3, 3, "F");
    pdf.rect(cardX, y + 1.3, cardW, 1.3, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(18);
    setText(pdf, OCEAN_DARK);
    pdf.text(String(card.value), cardX + cardW / 2, y + 13.5, {
      align: "center",
    });
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7.5);
    setText(pdf, SLATE);
    pdf.text(String(card.label), cardX + cardW / 2, y + 19.5, {
      align: "center",
    });
  });
  return y + cardH + 8;
}

function drawDistributionRow(pdf, star, count, total, x, y, w) {
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  setText(pdf, INK);
  pdf.text(String(star), x, y);
  drawStar(pdf, x + 5.4, y - 1.4, 1.8, GOLD);

  const barX = x + 12;
  const cntW = 14;
  const barW = w - 12 - cntW;
  const barH = 5;
  const barY = y - 3.7;

  setFill(pdf, TRACK);
  pdf.roundedRect(barX, barY, barW, barH, 2.5, 2.5, "F");
  const ratio = total ? count / total : 0;
  if (ratio > 0) {
    setFill(pdf, OCEAN);
    pdf.roundedRect(barX, barY, Math.max(barW * ratio, barH), barH, 2.5, 2.5, "F");
  }

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  setText(pdf, SLATE);
  pdf.text(String(count), x + w, y, { align: "right" });
  return y + 8;
}

function drawTable(pdf, encuestas, x, startY, w) {
  const cols = [
    { label: "Visitante", width: 58 },
    { label: "Origen", width: 50 },
    { label: "Puntuación", width: 32, align: "center" },
    { label: "Fecha", width: w - 58 - 50 - 32 },
  ];
  const rowH = 8;
  let y = startY;

  const drawHead = () => {
    setFill(pdf, OCEAN);
    pdf.rect(x, y, w, 8, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8.5);
    setText(pdf, WHITE);
    let cellX = x + 3;
    cols.forEach((col) => {
      if (col.align === "center") {
        pdf.text(col.label, cellX + col.width / 2 - 3, y + 5.4, {
          align: "center",
        });
      } else {
        pdf.text(col.label, cellX, y + 5.4);
      }
      cellX += col.width;
    });
    y += 8;
  };

  drawHead();
  encuestas.forEach((encuesta, index) => {
    if (y + rowH > PAGE.H - 20) {
      pdf.addPage();
      y = 20;
      drawHead();
    }
    if (index % 2 === 0) {
      setFill(pdf, [248, 250, 252]);
      pdf.rect(x, y, w, rowH, "F");
    }
    setDraw(pdf, BORDER);
    pdf.setLineWidth(0.2);
    pdf.line(x, y + rowH, x + w, y + rowH);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8.5);
    setText(pdf, INK);

    const origen =
      [VISITOR_TYPE_LABELS[encuesta.visitorType] || encuesta.visitorType, encuesta.country]
        .filter(Boolean)
        .join(" · ") || "—";
    const cells = [
      truncate(pdf, encuesta.nombre || "Sin nombre", cols[0].width - 5),
      truncate(pdf, origen, cols[1].width - 5),
      encuesta.puntuacion ? `${encuesta.puntuacion}/5` : "—",
      formatDateShort(encuesta.fecha),
    ];
    let cellX = x + 3;
    cols.forEach((col, colIndex) => {
      if (col.align === "center") {
        pdf.text(String(cells[colIndex]), cellX + col.width / 2 - 3, y + 5.4, {
          align: "center",
        });
      } else {
        pdf.text(String(cells[colIndex]), cellX, y + 5.4);
      }
      cellX += col.width;
    });
    y += rowH;
  });
  return y;
}

// ---------------------------------------------------------------------------
// Reporte general con resumen, promedios, distribución y tabla.
// ---------------------------------------------------------------------------
export async function exportSurveyReportPdf(encuestas, stats = {}) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const { W, margin } = PAGE;
  const contentW = W - margin * 2;
  const list = Array.isArray(encuestas) ? encuestas : [];

  const total = stats.total ?? list.length;
  const avg =
    stats.avg ??
    (total
      ? (list.reduce((sum, e) => sum + (Number(e.puntuacion) || 0), 0) / total).toFixed(1)
      : "0.0");
  const distribution =
    stats.distribution ??
    [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: list.filter((e) => e.puntuacion === star).length,
    }));

  const avgOf = (key) => {
    const values = list.map((e) => Number(e[key]) || 0).filter((v) => v > 0);
    return values.length
      ? values.reduce((a, b) => a + b, 0) / values.length
      : 0;
  };
  const foundYes = list.filter((e) => e.foundInformation === "si").length;
  const recPct = total ? Math.round((foundYes / total) * 100) : 0;

  let y = await drawHeader(
    pdf,
    "Reporte de Encuestas",
    "Resumen general de satisfacción",
  );

  y = drawStatCards(
    pdf,
    [
      { value: total, label: "Respuestas totales", accent: OCEAN },
      { value: `${avg}/5`, label: "Promedio general", accent: GOLD },
      { value: `${recPct}%`, label: "Encontró la información", accent: OCEAN },
    ],
    margin,
    y,
    contentW,
  );

  y = sectionHeader(pdf, "Promedio por dimensión", margin, y, contentW);
  y = drawRatingBar(pdf, "Facilidad de uso", round1(avgOf("usabilityRating")), margin, y, contentW);
  y = drawRatingBar(pdf, "Diseño visual", round1(avgOf("designRating")), margin, y, contentW);
  y = drawRatingBar(pdf, "Información turística", round1(avgOf("informationRating")), margin, y, contentW);
  y += 5;

  y = sectionHeader(pdf, "Distribución de puntuaciones", margin, y, contentW);
  distribution.forEach((d) => {
    y = drawDistributionRow(pdf, d.star, d.count, total, margin, y, contentW);
  });
  y += 5;

  y = sectionHeader(pdf, `Últimas respuestas (${list.length})`, margin, y, contentW);
  drawTable(pdf, list, margin, y, contentW);

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    drawFooter(pdf, `Página ${page} de ${pageCount}`);
  }

  const stamp = new Date().toISOString().slice(0, 10);
  pdf.save(`reporte-encuestas-${stamp}.pdf`);
}
