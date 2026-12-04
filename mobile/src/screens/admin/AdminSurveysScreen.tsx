import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Text, View } from 'react-native';
import { doc, onSnapshot } from 'firebase/firestore';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { db } from '../../services/firebase';
import { ManagementButton, ManagementNotice, ManagementPage } from '../../components/ManagementControls';
import { createManagementStyles } from '../../components/managementStyles';
import { surveyStatisticsCsv, surveyStatisticsRows, type SurveyStatistics } from '../../services/surveyStatistics';
import { useAppPalette } from '../../theme';

const labels: Record<string, string> = { usability: 'Facilidad de uso', design: 'Diseño', information: 'Información', foundInformation: '¿Encontró lo que buscaba?' };

export default function AdminSurveysScreen() {
  const theme = useAppPalette();
  const styles = useMemo(() => createManagementStyles(theme), [theme]);
  const [stats, setStats] = useState<SurveyStatistics | null>(null);
  const [error, setError] = useState('');
  useEffect(() => onSnapshot(doc(db, 'surveyStatistics', 'satisfaccion-v1'), (snapshot) => {
    setStats(snapshot.exists() ? snapshot.data() : { surveyId: 'satisfaccion-v1', total: 0, questions: {} });
    setError('');
  }, () => setError('No se pudieron cargar las estadísticas. Comprueba tu sesión administrativa.')), []);

  async function exportCsv() {
    if (!stats) return;
    const csv = surveyStatisticsCsv(stats);
    const filename = 'Promoweapp-encuesta-satisfaccion-v1.csv';
    if (Platform.OS === 'web') {
      const uri = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
      const anchor = document.createElement('a');
      anchor.href = uri; anchor.download = filename; anchor.click(); URL.revokeObjectURL(uri);
      return;
    }
    try {
      if (!await Sharing.isAvailableAsync()) throw new Error('Compartir archivos no está disponible en este dispositivo.');
      const file = new File(Paths.cache, filename);
      file.write('\ufeff' + csv);
      await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text', dialogTitle: 'Exportar estadísticas' });
    } catch (failure) { Alert.alert('No se pudo exportar', failure instanceof Error ? failure.message : 'Vuelve a intentar.'); }
  }

  return <ManagementPage styles={styles}>
    {!!error && <ManagementNotice styles={styles} icon="alert-circle-outline" text={error} />}
    <View style={styles.card}>
      <Text style={styles.heading}>Encuesta anónima de satisfacción</Text>
      <Text style={styles.label}>{stats ? `${stats.total || 0} respuestas` : 'Cargando estadísticas…'}</Text>
      <Text style={styles.muted}>Totales de la encuesta satisfaccion-v1, compartidos con la web. Los registros del formulario anterior se conservan separados.</Text>
      <ManagementButton styles={styles} icon="download-outline" title="Exportar CSV" disabled={!stats || !!error} onPress={() => void exportCsv()} />
    </View>
    {stats && Object.entries(labels).map(([question, label]) => <View key={question} style={styles.card}>
      <Text style={styles.heading}>{label}</Text>
      {surveyStatisticsRows(stats).filter((row) => row.question === question).map((row) => <View key={row.value} style={styles.row}>
        <Text style={[styles.label, styles.grow]}>{row.value === 'si' ? 'Sí' : row.value === 'parcialmente' ? 'Parcialmente' : row.value === 'no' ? 'No' : `${row.value} / 5`}</Text>
        <Text style={styles.muted}>{row.count} · {row.percentage.toFixed(2)} %</Text>
      </View>)}
    </View>)}
  </ManagementPage>;
}
