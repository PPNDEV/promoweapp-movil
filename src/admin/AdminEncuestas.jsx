import { useCallback, useEffect, useState } from "react";
import {
  FaChartPie,
  FaFilePdf,
  FaStar,
  FaSyncAlt,
  FaTrash,
} from "react-icons/fa";
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
} from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { db } from "../services/firestore";
import { functions } from "../services/firebaseFunctions";
import { exportSurveyReportPdf } from "./surveyPdf";

const PAGE_LIMIT = 50;

const visitorTypeLabels = {
  local: "Local",
  nacional: "Nacional",
  extranjero: "Extranjero",
};

const foundLabels = {
  si: "Si",
  parcialmente: "Parcialmente",
  no: "No",
};

function StarRating({ value }) {
  return (
    <span className="star-rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <FaStar
          key={star}
          className={`star-rating-icon ${star <= value ? "is-active" : ""}`}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

function formatDate(date) {
  if (!date) return "-";
  return date.toLocaleDateString("es-EC", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ---------------------------------------------------------------------------
// Reporte PDF de encuesta: identidad visual de Visita Santa Rosa (escudo,
// paleta navy/ocean/gold), tarjetas de datos y medidores de calificación.
// ---------------------------------------------------------------------------
const PDF_COLORS = {
  navy: [13, 33, 55],
  ocean: [10, 126, 164],
  oceanDark: [8, 95, 122],
  gold: [232, 167, 51],
  goldDark: [196, 138, 32],
  gray100: [241, 245, 249],
  gray200: [226, 232, 240],
  gray500: [100, 116, 139],
  gray700: [51, 65, 85],
  white: [255, 255, 255],
  green: [34, 150, 100],
  red: [200, 70, 60],
};

function loadImageElement(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function foundInfoColor(value) {
  if (value === "si") return PDF_COLORS.green;
  if (value === "no") return PDF_COLORS.red;
  return PDF_COLORS.gold;
}

async function exportEncuestaPdf(encuesta) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  const c = PDF_COLORS;

  const setFill = (color) => pdf.setFillColor(color[0], color[1], color[2]);
  const setDraw = (color) => pdf.setDrawColor(color[0], color[1], color[2]);
  const setText = (color) => pdf.setTextColor(color[0], color[1], color[2]);

  const logo = await loadImageElement(
    `${import.meta.env.BASE_URL}escudo-vector-02-247x300.png`,
  );

  // ---- Cabecera de marca ----------------------------------------------
  const headerHeight = 40;
  setFill(c.navy);
  pdf.rect(0, 0, pageWidth, headerHeight, "F");
  setFill(c.gold);
  pdf.rect(0, headerHeight, pageWidth, 2.2, "F");

  let logoRight = marginX;
  if (logo) {
    const logoH = 25;
    const logoW = logoH * (logo.naturalWidth / logo.naturalHeight || 0.82);
    setFill(c.white);
    pdf.roundedRect(marginX - 1.5, 6.5, logoW + 3, logoH + 3, 2.4, 2.4, "F");
    pdf.addImage(logo, "PNG", marginX, 8, logoW, logoH);
    logoRight = marginX + logoW + 8;
  }

  setText(c.gold);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(17);
  pdf.text("VISITA SANTA ROSA", logoRight, 17);
  setText(c.white);
  pdf.setFontSize(11.5);
  pdf.text("Encuesta de satisfacción turística", logoRight, 24.5);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.setTextColor(210, 222, 232);
  pdf.text("Archipiélago de Jambelí · El Oro, Ecuador", logoRight, 30.5);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7.5);
  setText(c.gold);
  pdf.text("REPORTE GENERADO", pageWidth - marginX, 13, { align: "right" });
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(230, 236, 242);
  pdf.text(
    new Date().toLocaleString("es-EC"),
    pageWidth - marginX,
    18.5,
    { align: "right" },
  );
  pdf.setFontSize(7.5);
  pdf.setTextColor(180, 196, 210);
  pdf.text(`ID: ${encuesta.id}`, pageWidth - marginX, 24, { align: "right" });

  let y = headerHeight + 14;

  // ---- Utilidades de dibujo --------------------------------------------
  const sectionTitle = (label) => {
    setFill(c.gold);
    pdf.roundedRect(marginX, y - 3.6, 3.2, 3.2, 0.8, 0.8, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10.5);
    setText(c.navy);
    pdf.text(label.toUpperCase(), marginX + 6, y);
    y += 7;
  };

  const fitLines = (text, maxWidth, maxLines) => {
    const lines = pdf.splitTextToSize(String(text || "-"), maxWidth);
    if (lines.length <= maxLines) return lines;
    const clipped = lines.slice(0, maxLines);
    clipped[maxLines - 1] = `${clipped[maxLines - 1].replace(/\s+\S*$/, "")}…`;
    return clipped;
  };

  // Tarjeta de datos del visitante: rejilla de 2 columnas con fondo suave.
  const drawInfoCard = (fields) => {
    const colWidth = (contentWidth - 8) / 2;
    const rowHeight = 12.4;
    const rows = Math.ceil(fields.length / 2);
    const padTop = 4;
    const cardHeight = padTop + rows * rowHeight + 3;

    setFill(c.gray100);
    setDraw(c.gray200);
    pdf.roundedRect(marginX, y, contentWidth, cardHeight, 3, 3, "FD");

    fields.forEach(([label, value], index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const fx = marginX + 5 + col * (colWidth + 8);
      const fy = y + padTop + row * rowHeight + 4;

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(7);
      setText(c.gray500);
      pdf.text(label.toUpperCase(), fx, fy);

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      setText(c.navy);
      const lines = fitLines(value, colWidth - 4, 2);
      pdf.text(lines, fx, fy + 5);
    });

    y += cardHeight + 9;
  };

  // Medidor segmentado (5 bloques) para calificaciones.
  const drawRatingRow = (label, value, big = false) => {
    const numValue = Number(value) || 0;
    const barWidth = big ? contentWidth - 24 : 96;
    const barHeight = big ? 5.4 : 3.6;
    const segGap = 1.4;
    const segWidth = barWidth / 5;
    const barX = marginX + (big ? 0 : 60);
    const barY = y + (big ? 3 : -3);

    pdf.setFont("helvetica", big ? "bold" : "normal");
    pdf.setFontSize(big ? 10.5 : 9);
    setText(c.navy);
    pdf.text(label, marginX, y);

    for (let i = 0; i < 5; i += 1) {
      setFill(i < numValue ? c.gold : c.gray200);
      pdf.roundedRect(
        barX + i * segWidth,
        barY,
        segWidth - segGap,
        barHeight,
        1,
        1,
        "F",
      );
    }

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(big ? 12 : 9.5);
    setText(c.goldDark);
    pdf.text(
      `${numValue || "-"}/5`,
      barX + barWidth + 5,
      y + (big ? barHeight + 3.5 : 0),
    );

    y += big ? 14 : 8;
  };

  // ---- Sección: datos del visitante -------------------------------------
  sectionTitle("Datos del visitante");
  drawInfoCard([
    ["Nombre", encuesta.nombre],
    ["Cédula / documento", encuesta.cedula],
    [
      "Tipo de visitante",
      visitorTypeLabels[encuesta.visitorType] || encuesta.visitorType,
    ],
    ["País de residencia", encuesta.country],
    ["Estado / provincia", encuesta.province],
    ["Celular", encuesta.phone],
    ["Correo electrónico", encuesta.email],
    ["Fecha de registro", formatDate(encuesta.fecha)],
  ]);

  // ---- Sección: evaluación de la experiencia ----------------------------
  sectionTitle("Evaluación de la experiencia");
  drawRatingRow("Facilidad de uso", encuesta.usabilityRating);
  drawRatingRow("Diseño visual", encuesta.designRating);
  drawRatingRow("Información turística", encuesta.informationRating);
  y += 3;
  drawRatingRow("Calificación general", encuesta.puntuacion, true);

  // Píldora de "¿Encontró la información?"
  const foundLabel =
    foundLabels[encuesta.foundInformation] ||
    encuesta.foundInformation ||
    "Sin respuesta";
  const foundColor = foundInfoColor(encuesta.foundInformation);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  setText(c.navy);
  pdf.text("¿Encontró la información que buscaba?", marginX, y + 2);
  pdf.setFontSize(9);
  const pillWidth = pdf.getTextWidth(foundLabel) + 10;
  setFill(foundColor);
  pdf.roundedRect(pageWidth - marginX - pillWidth, y - 3.2, pillWidth, 6.4, 3.2, 3.2, "F");
  setText(c.white);
  pdf.text(foundLabel, pageWidth - marginX - pillWidth / 2, y + 1, {
    align: "center",
  });
  y += 12;

  // ---- Sección: comentario -----------------------------------------------
  const comentario = encuesta.comentarios || "Sin comentarios registrados.";
  pdf.setFont(
    "helvetica",
    encuesta.comentarios ? "normal" : "italic",
  );
  pdf.setFontSize(10);
  const commentLines = pdf.splitTextToSize(comentario, contentWidth - 14);
  const commentBoxHeight = commentLines.length * 5.2 + 9;

  if (y + 7 + commentBoxHeight > pageHeight - 24) {
    pdf.addPage();
    y = 20;
  }

  sectionTitle("Comentario del visitante");
  pdf.setFont(
    "helvetica",
    encuesta.comentarios ? "normal" : "italic",
  );
  pdf.setFontSize(10);

  setFill(c.white);
  setDraw(c.gray200);
  pdf.roundedRect(marginX, y, contentWidth, commentBoxHeight, 3, 3, "FD");
  setFill(c.gold);
  pdf.rect(marginX, y, 1.6, commentBoxHeight, "F");
  setText(c.gray700);
  pdf.text(commentLines, marginX + 8, y + 7);

  // ---- Pie de página en todas las páginas ---------------------------------
  const pageCount = pdf.internal.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    setDraw(c.gray200);
    pdf.line(marginX, pageHeight - 16, pageWidth - marginX, pageHeight - 16);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    setText(c.gray500);
    pdf.text(
      "Visita Santa Rosa · Reporte generado automáticamente",
      marginX,
      pageHeight - 10,
    );
    pdf.text(
      `Página ${page} de ${pageCount}`,
      pageWidth - marginX,
      pageHeight - 10,
      { align: "right" },
    );
  }

  pdf.save(`encuesta-${encuesta.id}.pdf`);
}

export default function AdminEncuestas({
  onLivePreviewChange = () => {},
  onDirtyChange = () => {},
}) {
  const [encuestas, setEncuestas] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchEncuestas = useCallback(async () => {
    const q = query(
      collection(db, "encuestas_satisfaccion"),
      orderBy("fecha", "desc"),
      limit(PAGE_LIMIT),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        nombre: data.nombre || "",
        cedula: data.cedula || "",
        visitorType: data.visitor_type || "",
        country: data.country || "",
        province: data.province || data.city || "",
        phone: data.phone || "",
        email: data.email || "",
        usabilityRating: data.usability_rating || 0,
        designRating: data.design_rating || 0,
        informationRating: data.information_rating || 0,
        foundInformation: data.found_information || "",
        puntuacion: data.puntuacion || 0,
        comentarios: data.comentarios || data.comment || "",
        fecha: data.fecha?.toDate?.() || null,
      };
    });
  }, []);

  useEffect(() => {
    let isMounted = true;

    void fetchEncuestas()
      .then((nextEncuestas) => {
        if (isMounted) {
          setEncuestas(nextEncuestas);
        }
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [fetchEncuestas]);

  const loadEncuestas = useCallback(async () => {
    setLoading(true);
    try {
      setEncuestas(await fetchEncuestas());
    } finally {
      setLoading(false);
    }
  }, [fetchEncuestas]);

  useEffect(
    () => () => {
      onDirtyChange(false);
      onLivePreviewChange(null);
    },
    [onDirtyChange, onLivePreviewChange],
  );

  const del = async (id) => {
    if (!confirm("Eliminar esta encuesta?")) {
      return;
    }

    try {
      const adminDeleteSurvey = httpsCallable(functions, "adminDeleteSurvey");
      await adminDeleteSurvey({ id });
      setEncuestas((current) =>
        current.filter((encuesta) => encuesta.id !== id),
      );
    } catch (error) {
      console.error("No se pudo eliminar la encuesta:", error);
      alert(
        error?.message ||
          "No se pudo eliminar la encuesta. Verifica tus permisos.",
      );
    }
  };

  const total = encuestas.length;
  const avg =
    total > 0
      ? (encuestas.reduce((sum, e) => sum + e.puntuacion, 0) / total).toFixed(1)
      : "0.0";
  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: encuestas.filter((e) => e.puntuacion === star).length,
  }));

  const handleReportPdf = async () => {
    if (!encuestas.length) return;
    try {
      await exportSurveyReportPdf(encuestas, { total, avg, distribution });
    } catch (error) {
      console.error("No se pudo generar el reporte:", error);
      alert("No se pudo generar el reporte PDF.");
    }
  };

  return (
    <div>
      <div className="admin-table-card">
        <div className="admin-table-header">
          <h2>
            <FaChartPie className="inline-icon" aria-hidden="true" />
            Encuestas de Satisfaccion ({total})
          </h2>
          <div
            style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}
          >
            <button
              type="button"
              className="btn btn-outline"
              onClick={loadEncuestas}
              disabled={loading}
            >
              <FaSyncAlt className="inline-icon" aria-hidden="true" />
              Actualizar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleReportPdf}
              disabled={loading || total === 0}
              title="Descargar reporte general en PDF"
            >
              <FaFilePdf className="inline-icon" aria-hidden="true" />
              Reporte PDF
            </button>
          </div>
        </div>

        <div className="admin-survey-summary">
          <div className="admin-survey-metric">
            <div className="admin-survey-value admin-survey-value-ocean">
              {avg}
            </div>
            <div className="admin-survey-label">
              Promedio
            </div>
            <StarRating value={Math.round(Number(avg))} />
          </div>
          <div className="admin-survey-metric">
            <div className="admin-survey-value admin-survey-value-gold">
              {total}
            </div>
            <div className="admin-survey-label">
              Total respuestas
            </div>
          </div>
          <div className="admin-survey-distribution">
            {distribution.map((d) => (
              <div key={d.star} className="admin-survey-dist-row">
                <span className="admin-survey-dist-star">
                  {d.star}*
                </span>
                <progress
                  className="admin-survey-progress"
                  value={d.count}
                  max={total || 1}
                />
                <span className="admin-survey-dist-count">
                  {d.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {!loading && encuestas.length >= PAGE_LIMIT && (
          <p className="admin-inspector-muted admin-inspector-pad">
            Mostrando las {PAGE_LIMIT} encuestas mas recientes para reducir
            lecturas.
          </p>
        )}

        {loading ? (
          <div className="admin-loading-state">
            Cargando encuestas...
          </div>
        ) : encuestas.length === 0 ? (
          <div className="admin-loading-state">
            No hay encuestas de satisfaccion registradas.
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Visitante</th>
                <th>Origen</th>
                <th>Puntuacion</th>
                <th>Comentarios</th>
                <th>Fecha</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {encuestas.map((e) => (
                <tr key={e.id}>
                  <td>
                    <div>{e.nombre || <em>Sin nombre</em>}</div>
                    <small>{e.cedula || "Sin cedula"}</small>
                  </td>
                  <td>
                    <div>
                      {visitorTypeLabels[e.visitorType] || e.visitorType || "-"}
                    </div>
                    <small>
                      {[e.country, e.province].filter(Boolean).join(", ") ||
                        "-"}
                    </small>
                  </td>
                  <td>
                    <StarRating value={e.puntuacion} />
                  </td>
                  <td className="admin-comment-cell">
                    {e.comentarios || (
                      <em className="admin-comment-empty">
                        Sin comentarios
                      </em>
                    )}
                  </td>
                  <td>{formatDate(e.fecha)}</td>
                  <td>
                    <button
                      className="action-btn"
                      title="Exportar PDF"
                      onClick={() => exportEncuestaPdf(e)}
                    >
                      <FaFilePdf className="inline-icon" aria-hidden="true" />
                    </button>
                    <button
                      className="action-btn del-btn"
                      title="Eliminar"
                      onClick={() => del(e.id)}
                    >
                      <FaTrash className="inline-icon" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
