export const surveyQuestionValues: Record<string, string[]> = {
  usability: ['1', '2', '3', '4', '5'], design: ['1', '2', '3', '4', '5'],
  information: ['1', '2', '3', '4', '5'], foundInformation: ['si', 'parcialmente', 'no'],
};
export type SurveyStatistics = { surveyId?: string; total?: number; questions?: Record<string, Record<string, number>> };

export function surveyStatisticsRows(stats: SurveyStatistics) {
  return Object.entries(surveyQuestionValues).flatMap(([question, values]) => {
    const counts = stats.questions?.[question] || {};
    const total = values.reduce((sum, value) => sum + (Number(counts[value]) || 0), 0);
    return values.map((value) => ({ surveyId: stats.surveyId || 'satisfaccion-v1', question, value,
      count: Number(counts[value]) || 0, percentage: total ? (Number(counts[value]) || 0) * 100 / total : 0 }));
  });
}
export function surveyStatisticsCsv(stats: SurveyStatistics) {
  return ['surveyId,question,value,count,percentage', ...surveyStatisticsRows(stats).map((row) =>
    [row.surveyId, row.question, row.value, row.count, row.percentage.toFixed(2)].join(','))].join('\r\n');
}
