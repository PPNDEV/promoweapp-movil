import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { average, collection, count, getAggregateFromServer, limit, onSnapshot, query, where } from 'firebase/firestore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type AppPalette, useAppPalette } from '../../theme';
import { postPublicForm } from '../../services/backend';
import { db } from '../../services/firebase';
import { FavoriteItem } from '../../services/touristFavorites';
import { useTourismContent } from '../../context/TourismContentContext';
import { moduleConfigs, TourismItem } from '../../services/tourismContent';
import { isFavorite as checkFavorite, toggleFavorite } from '../../services/touristFavorites';

function DetailRow({ icon, label, value, styles, accent }: {
  icon: keyof typeof Ionicons.glyphMap; label: string; value: string;
  styles: ReturnType<typeof createStyles>; accent: string;
}) {
  if (!value) return null;

  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>
        <Ionicons name={icon} size={18} color={accent} />
      </View>
      <View style={styles.detailTextWrap}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

export default function PlaceDetailsScreen({ route, navigation }: any) {
  const theme = useAppPalette();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { bottom } = useSafeAreaInsets();
  const { type, id, title, saved } = route.params || {};
  const { items, findItem, findById } = useTourismContent();
  const [favorite, setFavorite] = useState(false);
  const [rating, setRating] = useState(0);
  const [name, setName] = useState('');
  const [cedula, setCedula] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submissionFeedback, setSubmissionFeedback] = useState<{ text: string; success?: boolean } | null>(null);
  const [reviews, setReviews] = useState<{ id: string; nombre: string; opinion: string; calificacion: number }[]>([]);
  const [reviewSummary, setReviewSummary] = useState<{ total: number; average: number } | null>(null);
  const [reviewError, setReviewError] = useState('');

  const item = useMemo<TourismItem | undefined>(() => {
    if (type && id) {
      const live = findItem(type, id);
      const local = saved as FavoriteItem | undefined;
      return live || (local ? { ...local, raw: {}, price: '', details: [] } : undefined);
    }
    if (id) return findById(id);
    return items.find((entry) => entry.title === title);
  }, [findById, findItem, id, items, saved, title, type]);

  useEffect(() => {
    if (!item) return;
    checkFavorite(item).then(setFavorite).catch(() => undefined);
  }, [item]);

  useEffect(() => {
    setReviews([]);
    setReviewSummary(null);
    setReviewError('');
    if (!item) return;
    let active = true;
    let requestNumber = 0;
    const approvedQuery = query(collection(db, 'resenas_turisticas'), where('estado', '==', 'aprobada'), where('objetivoId', '==', item.id));
    const unsubscribe = onSnapshot(query(approvedQuery, limit(20)), { includeMetadataChanges: true }, (snapshot) => {
      const currentRequest = ++requestNumber;
      setReviews(snapshot.docs.map((entry) => ({
        id: entry.id, nombre: String(entry.data().nombre || 'Visitante'),
        opinion: String(entry.data().opinion || ''), calificacion: Number(entry.data().calificacion) || 0,
      })));
      if (snapshot.metadata.fromCache) {
        setReviewError('El promedio de las reseñas se actualiza con conexión.');
        return;
      }
      setReviewError('');
      if (snapshot.empty) {
        setReviewSummary({ total: 0, average: 0 });
        return;
      }
      // Aggregate the full approved set, rather than calculating a page average.
      void getAggregateFromServer(approvedQuery, { total: count(), average: average('calificacion') }).then((result) => {
        if (active && currentRequest === requestNumber) {
          setReviewSummary({ total: result.data().total, average: result.data().average ?? 0 });
        }
      }).catch(() => {
        if (active && currentRequest === requestNumber) setReviewError('No se pudo actualizar el promedio.');
      });
    }, () => {
      requestNumber++;
      if (active) setReviewError('No se pudieron cargar las reseñas aprobadas.');
    });
    return () => { active = false; unsubscribe(); };
  }, [item?.id]);

  if (!item) {
    return (
      <View style={styles.empty}>
        <Ionicons name="alert-circle-outline" size={42} color={theme.muted} />
        <Text style={styles.emptyTitle}>Lugar no encontrado</Text>
        <Text style={styles.emptyText}>El contenido puede no estar sincronizado todavía o el QR no coincide con un registro publicado.</Text>
      </View>
    );
  }

  const config = moduleConfigs[item.type];

  const handleFavorite = async () => {
    const result = await toggleFavorite(item);
    setFavorite(result.isFavorite);
  };

  const submitReview = async () => {
    if (!name.trim() || !/^\d{10}$/.test(cedula) || comment.trim().length < 10) {
      setSubmissionFeedback({ text: 'Completa nombre, cédula y al menos 10 caracteres de comentario.' });
      return;
    }
    if (rating === 0) {
      setSubmissionFeedback({ text: 'Selecciona una calificación de 1 a 5 estrellas.' });
      return;
    }

    setSubmissionFeedback(null);
    setSubmitting(true);
    try {
      await postPublicForm('reviews', {
        nombre: name.trim(), cedula, objetivoId: item.id,
        objetivoNombre: item.title, isla: item.island || item.location,
        tipoObjetivo: ['gastronomia', 'hospedajes'].includes(item.type) ? 'establecimiento' : 'atractivo',
        opinion: comment.trim(), calificacion: rating,
      });
      setCedula('');
      setSubmissionFeedback({ text: 'Reseña enviada. Tu opinión quedó pendiente de aprobación.', success: true });
      setRating(0);
      setComment('');
    } catch (error) {
      setSubmissionFeedback({ text: error instanceof Error && error.message === 'duplicate-review'
        ? 'Ya registraste una reseña para este lugar.' : 'No se pudo enviar. Comprueba los datos y la conexión.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: 32 + bottom }} keyboardShouldPersistTaps="handled">
      <Image source={{ uri: item.image }} style={styles.image} />
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <View style={[styles.typeBadge, { backgroundColor: `${config.color}1A` }]}>
            <Ionicons name={config.icon as any} size={16} color={theme.text} />
            <Text style={styles.typeBadgeText}>{config.label}</Text>
          </View>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={favorite ? 'Quitar de favoritos' : 'Guardar en favoritos'} style={styles.favoriteButton} onPress={handleFavorite}>
            <Ionicons name={favorite ? 'heart' : 'heart-outline'} size={22} color={favorite ? '#ef4444' : theme.muted} />
          </TouchableOpacity>
        </View>

        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.subtitle}>{item.subtitle}</Text>
        <Text style={styles.description}>{item.description}</Text>

        <View style={styles.quickDetails}>
          <DetailRow styles={styles} accent={theme.accent} icon="location-outline" label="Ubicación" value={item.location || item.island} />
          <DetailRow styles={styles} accent={theme.accent} icon="call-outline" label="Contacto" value={item.contact} />
          <DetailRow styles={styles} accent={theme.accent} icon="time-outline" label="Horario/Frecuencia" value={item.schedule} />
          <DetailRow styles={styles} accent={theme.accent} icon="cash-outline" label="Tarifa referencial" value={item.price} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ficha turística</Text>
          {item.details.map((detail) => (
            <View key={`${detail.label}-${detail.value}`} style={styles.infoPill}>
              <Text style={styles.infoLabel}>{detail.label}</Text>
              <Text style={styles.infoValue}>{detail.value}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.section, styles.reviewCard]}>
          <Text style={styles.sectionTitle}>Reseñas aprobadas</Text>
          <Text style={styles.sectionText}>{reviewSummary ? reviewSummary.total ? `${reviewSummary.average.toFixed(1)} / 5 · ${reviewSummary.total} reseñas aprobadas` : 'Todavía no hay reseñas aprobadas.' : reviewError ? 'Promedio no disponible.' : 'Consultando promedio…'}</Text>
          {!!reviewError && <Text accessibilityRole="alert" style={styles.sectionText}>{reviewError}</Text>}
          {reviews.map((review) => <View key={review.id} style={styles.infoPill}>
            <Text style={styles.infoValue}>{review.nombre} · {review.calificacion} / 5</Text>
            <Text style={styles.sectionText}>{review.opinion}</Text>
          </View>)}
        </View>
        <View style={[styles.section, styles.reviewCard]}>
          <Text style={styles.sectionTitle}>Tu experiencia</Text>
          <Text style={styles.sectionText}>
            Las reseñas se envían a moderación antes de hacerse públicas, como indica el flujo de calidad del GAD.
          </Text>
          <TextInput style={styles.commentInput} accessibilityLabel="Nombre" placeholder="Tu nombre" placeholderTextColor={theme.muted} value={name} onChangeText={setName} />
          <TextInput style={styles.commentInput} accessibilityLabel="Cédula" placeholder="Cédula" value={cedula}
            placeholderTextColor={theme.muted}
            inputMode="numeric" maxLength={10} onChangeText={(value) => setCedula(value.replace(/[^0-9]/g, ''))} />
          <View style={styles.ratingWrap}>
            {[1, 2, 3, 4, 5].map((value) => (
              <TouchableOpacity key={value} accessibilityRole="button" accessibilityLabel={`Calificar con ${value} de 5 estrellas`}
                accessibilityState={{ selected: rating === value }} style={styles.starButton} onPress={() => setRating(value)}>
                <Ionicons name={rating >= value ? 'star' : 'star-outline'} size={27} color={rating >= value ? '#eab308' : theme.muted} />
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={[styles.commentInput, styles.multiline]}
            placeholder="Cuéntanos qué te pareció este lugar"
            placeholderTextColor={theme.muted}
            value={comment}
            onChangeText={setComment}
            multiline
          />
          {submissionFeedback && <Text accessibilityRole="alert" accessibilityLiveRegion="polite"
            style={[styles.sectionText, submissionFeedback.success ? styles.reviewSuccess : styles.reviewFailure]}>{submissionFeedback.text}</Text>}
          <TouchableOpacity accessibilityRole="button" style={[styles.submitButton, submitting && styles.submitButtonDisabled]} onPress={submitReview} disabled={submitting}>
            <Ionicons name="send-outline" size={18} color="#ffffff" />
            <Text style={styles.submitButtonText}>{submitting ? 'Enviando...' : 'Enviar reseña'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.submitButton, styles.surveyButton]} onPress={() => navigation.navigate('PublicForm', { mode: 'survey' })}>
            <Ionicons name="clipboard-outline" size={18} color={theme.accent} />
            <Text style={[styles.submitButtonText, { color: theme.accent }]}>Responder encuesta</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const createStyles = (theme: AppPalette) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background },
  image: { width: '100%', height: 250, backgroundColor: theme.soft },
  body: { padding: 18 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  typeBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16 },
  typeBadgeText: { color: theme.text, fontWeight: '900', fontSize: 13 },
  favoriteButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.border,
  },
  title: { color: theme.text, fontSize: 28, lineHeight: 34, fontWeight: '900', marginBottom: 6 },
  subtitle: { color: theme.accent, fontWeight: '800', marginBottom: 12 },
  description: { color: theme.muted, fontSize: 16, lineHeight: 24 },
  quickDetails: { marginTop: 18, gap: 10 },
  detailRow: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    backgroundColor: theme.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.border,
  },
  detailIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: theme.accentSurface, alignItems: 'center', justifyContent: 'center' },
  detailTextWrap: { flex: 1 },
  detailLabel: { color: theme.muted, fontWeight: '800', fontSize: 12, marginBottom: 2 },
  detailValue: { color: theme.text, fontWeight: '700', lineHeight: 19 },
  section: { marginTop: 24 },
  sectionTitle: { color: theme.text, fontSize: 20, fontWeight: '900', marginBottom: 10 },
  sectionText: { color: theme.muted, lineHeight: 20, marginBottom: 12 },
  reviewCard: { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1, borderRadius: 18, padding: 16, paddingBottom: 22 },
  reviewSuccess: { color: theme.accent, fontWeight: '700' },
  reviewFailure: { color: theme.text, fontWeight: '700' },
  infoPill: {
    padding: 12,
    borderRadius: 13,
    backgroundColor: theme.card,
    borderWidth: 1,
    borderColor: theme.border,
    marginBottom: 8,
  },
  infoLabel: { color: theme.muted, fontSize: 12, fontWeight: '900', marginBottom: 3 },
  infoValue: { color: theme.text, fontWeight: '700', lineHeight: 19 },
  ratingWrap: { flexDirection: 'row', gap: 4, justifyContent: 'center', marginBottom: 12 },
  starButton: { flex: 1, maxWidth: 48, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  commentInput: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 14,
    padding: 12,
    color: theme.text,
    backgroundColor: theme.soft,
    marginBottom: 12,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.primary,
    paddingVertical: 14,
    borderRadius: 14,
  },
  surveyButton: { backgroundColor: theme.accentSurface, marginTop: 10 },
  submitButtonDisabled: { opacity: 0.65 },
  submitButtonText: { color: '#ffffff', fontWeight: '900', fontSize: 15 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: theme.background },
  emptyTitle: { color: theme.text, fontSize: 20, fontWeight: '900', marginTop: 12 },
  emptyText: { color: theme.muted, textAlign: 'center', marginTop: 8, lineHeight: 20 },
});
