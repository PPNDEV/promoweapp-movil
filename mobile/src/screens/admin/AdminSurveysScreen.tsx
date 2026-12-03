import React, { useEffect, useMemo, useState } from 'react';
import { type DimensionValue, StyleSheet, Text, View } from 'react-native';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { ManagementNotice, ManagementPage } from '../../components/ManagementControls';
import { createManagementStyles } from '../../components/managementStyles';
import { useAppPalette } from '../../theme';

const categories = [
  ['usability_rating', 'Facilidad de uso'],
  ['design_rating', 'Diseño'],
  ['information_rating', 'Información'],
];

export default function AdminSurveysScreen() {
  const theme = useAppPalette();
  const styles = useMemo(() => createManagementStyles(theme), [theme]);
  const [scores, setScores] = useState<number[]>([]);
  const [count, setCount] = useState<number | null>(null);
  const [error, setError] = useState('');
  useEffect(() => onSnapshot(query(collection(db, 'encuestas_satisfaccion'), orderBy('fecha', 'desc'), limit(150)),
    (snapshot) => {
      setError('');
      setCount(snapshot.size);
      setScores(categories.map(([field]) => {
        const values = snapshot.docs.map((entry) => Number(entry.data()[field])).filter((value) => value >= 1 && value <= 5);
        return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
      }));
    }, () => setError('No se pudieron cargar los resultados.')), []);

  return (
    <ManagementPage styles={styles}>
      {error ? <ManagementNotice styles={styles} icon="alert-circle-outline" text={error} /> : (
        <View style={styles.card}>
          <Text style={styles.heading}>{count ?? 'Cargando…'}</Text>
          <Text style={styles.muted}>Encuestas recientes</Text>
        </View>
      )}
      {!error && scores.map((score, index) => (
        <View key={categories[index][0]} style={styles.card}>
          <View style={styles.row}>
            <Text style={[styles.label, styles.grow]}>{categories[index][1]}</Text>
            <Text style={styles.muted}>{score ? score.toFixed(2) + ' / 5' : 'Sin datos'}</Text>
          </View>
          <View style={[layout.track, { backgroundColor: theme.soft }]}>
            <View style={[layout.bar, { backgroundColor: theme.accent, width: (String(score * 20) + '%') as DimensionValue }]} />
          </View>
        </View>
      ))}
    </ManagementPage>
  );
}

const layout = StyleSheet.create({
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  bar: { height: '100%', borderRadius: 5 },
});
