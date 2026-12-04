export const SURVEY_QUESTIONS = { usability: ["1", "2", "3", "4", "5"], design: ["1", "2", "3", "4", "5"], information: ["1", "2", "3", "4", "5"], foundInformation: ["si", "parcialmente", "no"] };
export function surveyStatisticRows(statistics) {
  return Object.entries(SURVEY_QUESTIONS).flatMap(([question, values]) => {
    const counts = statistics?.questions?.[question] || {};
    const denominator = values.reduce((sum, value) => sum + Math.max(0, Number(counts[value]) || 0), 0);
    return values.map(value => { const count = Math.max(0, Number(counts[value]) || 0); return { surveyId: statistics?.surveyId || "satisfaccion-v1", question, value, count, percentage: denominator ? (count / denominator * 100).toFixed(2) : "0.00" }; });
  });
}
export function surveyStatisticsCsv(statistics) {
  return ["surveyId,question,value,count,percentage", ...surveyStatisticRows(statistics).map(row => [row.surveyId, row.question, row.value, row.count, row.percentage].map(value => `"${String(value).replace(/"/g, '""')}"`).join(","))].join("\r\n");
}
