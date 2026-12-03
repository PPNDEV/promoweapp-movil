import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import { useAppPalette } from '../../theme';
import { useTourismContent } from '../../context/TourismContentContext';
import { moduleConfigs, moduleOrder } from '../../services/tourismContent';

const HERO_AUTO_ADVANCE_MS = 5200;
const DEFAULT_COVER_RATIO = 16 / 9;

export default function TouristHomeScreen({ navigation }: any) {
  const { width } = useWindowDimensions();
  const { items, byType, loading, fromCache, heroSlides } = useTourismContent();
  const focused = useIsFocused();
  const theme = useAppPalette();
  const carousel = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [pageWidth, setPageWidth] = useState(width);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [coverRatios, setCoverRatios] = useState<Record<string, number>>({});
  const featured = useMemo(() => items.slice(0, 5), [items]);
  const slideCount = heroSlides.length;
  const selectedSlide = Math.min(currentSlide, Math.max(0, slideCount - 1));
  const selectedCover = heroSlides[selectedSlide];
  const heroHeight = pageWidth / (coverRatios[selectedCover?.bg] ?? DEFAULT_COVER_RATIO);

  useEffect(() => {
    let active = true;
    for (const { bg } of heroSlides) {
      Image.getSize(bg, (imageWidth, imageHeight) => {
        if (!active || imageWidth <= 0 || imageHeight <= 0) return;
        const ratio = imageWidth / imageHeight;
        setCoverRatios((ratios) => ratios[bg] === ratio ? ratios : { ...ratios, [bg]: ratio });
      }, () => undefined);
    }
    return () => { active = false; };
  }, [heroSlides]);

  useEffect(() => {
    if (slideCount <= 1 || dragging || !focused) return;
    const timer = setTimeout(() => {
      const next = (selectedSlide + 1) % slideCount;
      carousel.current?.scrollTo({ x: next * pageWidth, animated: next !== 0 });
    }, HERO_AUTO_ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [dragging, focused, pageWidth, selectedSlide, slideCount]);

  const handleLayout = (nextWidth: number) => {
    if (!nextWidth || nextWidth === pageWidth) return;
    setPageWidth(nextWidth);
    if (selectedSlide) {
      requestAnimationFrame(() => carousel.current?.scrollTo({ x: selectedSlide * nextWidth, animated: false }));
    }
  };

  return (
    <ScrollView style={[styles.screen, { backgroundColor: theme.background }]} contentContainerStyle={styles.content}>
      {slideCount > 0 && <View style={styles.carousel} onLayout={({ nativeEvent }) => handleLayout(nativeEvent.layout.width)}>
        <ScrollView ref={carousel} horizontal pagingEnabled directionalLockEnabled nestedScrollEnabled
          style={{ height: heroHeight }} contentContainerStyle={styles.carouselPages}
          scrollEnabled={slideCount > 1} showsHorizontalScrollIndicator={false} scrollEventThrottle={16}
          onScrollBeginDrag={() => setDragging(true)}
          onScrollEndDrag={() => setDragging(false)}
          onMomentumScrollBegin={() => setDragging(true)}
          onMomentumScrollEnd={() => setDragging(false)}
          onScroll={({ nativeEvent }) => {
            const index = Math.round(nativeEvent.contentOffset.x / pageWidth);
            setCurrentSlide(Math.max(0, Math.min(index, slideCount - 1)));
          }}>
          {heroSlides.map((slide, index) => (
            <Image key={slide.id} source={{ uri: slide.bg }} resizeMode="contain"
              style={{ width: pageWidth, height: pageWidth / (coverRatios[slide.bg] ?? DEFAULT_COVER_RATIO) }}
              accessible={index === selectedSlide} accessibilityLabel={slide.title}
              aria-hidden={index !== selectedSlide} />
          ))}
        </ScrollView>
      </View>}

      {loading && (
        <View style={styles.loadingRow}>
          <ActivityIndicator color="#0891b2" />
          <Text style={styles.loadingText}>Sincronizando contenido turistico...</Text>
        </View>
      )}

      {fromCache && (
        <View style={styles.cacheBanner}>
          <Ionicons name="cloud-offline-outline" size={18} color="#0f766e" />
          <Text style={styles.cacheText}>Mostrando contenido guardado para uso sin conexion.</Text>
        </View>
      )}

      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.statValue, { color: theme.text }]}>{items.length}</Text>
          <Text style={[styles.statLabel, { color: theme.muted }]}>Registros</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.statValue, { color: theme.text }]}>6</Text>
          <Text style={[styles.statLabel, { color: theme.muted }]}>Modulos</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.statValue, { color: theme.text }]}>Offline</Text>
          <Text style={[styles.statLabel, { color: theme.muted }]}>Favoritos</Text>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Modulos turisticos</Text>
        <Text style={[styles.sectionHint, { color: theme.muted }]}>Contenido publico alineado con la web</Text>
      </View>

      <View style={styles.modulesGrid}>
        {moduleOrder.map((key) => {
          const config = moduleConfigs[key];
          const count = byType[key]?.length ?? 0;

          return (
            <TouchableOpacity
              key={key}
              style={[styles.moduleCard, { backgroundColor: theme.card, borderColor: theme.border }]}
              onPress={() => navigation.navigate('Catálogo', { initialType: key })}
            >
              <View style={[styles.moduleIcon, { backgroundColor: `${config.color}1A` }]}>
                <Ionicons name={config.icon as any} size={24} color={config.color} />
              </View>
              <Text style={[styles.moduleTitle, { color: theme.text }]}>{config.pluralLabel}</Text>
              <Text style={[styles.moduleDescription, { color: theme.muted }]}>{config.description}</Text>
              <Text style={styles.moduleCount}>{count} disponibles</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>Recomendados</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Catálogo')}>
          <Text style={styles.link}>Ver todos</Text>
        </TouchableOpacity>
      </View>

      {featured.map((item) => (
        <TouchableOpacity
          key={`${item.type}-${item.id}`}
          style={[styles.featuredCard, { backgroundColor: theme.card, borderColor: theme.border }]}
          onPress={() => navigation.navigate('PlaceDetailsScreen', { type: item.type, id: item.id })}
        >
          <ImageBackground source={{ uri: item.image }} style={styles.featuredImage} imageStyle={styles.featuredImageRadius}>
            <View style={[styles.featuredBadge, { backgroundColor: moduleConfigs[item.type].color }]}>
              <Text style={styles.featuredBadgeText}>{moduleConfigs[item.type].label}</Text>
            </View>
          </ImageBackground>
          <View style={styles.featuredBody}>
            <Text style={[styles.featuredTitle, { color: theme.text }]}>{item.title}</Text>
            <Text style={styles.featuredSubtitle}>{item.subtitle}</Text>
            <Text style={[styles.featuredDescription, { color: theme.muted }]} numberOfLines={2}>{item.description}</Text>
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f8fafc' },
  content: { paddingBottom: 28 },
  carousel: { marginBottom: 18, overflow: 'hidden', borderBottomLeftRadius: 28, borderBottomRightRadius: 28, backgroundColor: '#0f172a' },
  carouselPages: { alignItems: 'flex-start' },
  loadingRow: {
    marginHorizontal: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: { color: '#475569', fontWeight: '700' },
  cacheBanner: {
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#ccfbf1',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cacheText: { color: '#0f766e', flex: 1, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 20 },
  statCard: { flex: 1, backgroundColor: '#ffffff', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#e2e8f0' },
  statValue: { fontSize: 18, fontWeight: '900', color: '#0f172a' },
  statLabel: { color: '#64748b', marginTop: 4, fontSize: 12, fontWeight: '700' },
  sectionHeader: {
    paddingHorizontal: 16,
    marginBottom: 12,
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  sectionTitle: { color: '#0f172a', fontSize: 22, fontWeight: '900' },
  sectionHint: { color: '#64748b', fontSize: 12, flex: 1, textAlign: 'right' },
  modulesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 16, marginBottom: 22 },
  moduleCard: {
    width: '48.5%',
    minHeight: 168,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  moduleIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  moduleTitle: { fontSize: 16, fontWeight: '900', color: '#0f172a', marginBottom: 6 },
  moduleDescription: { color: '#64748b', fontSize: 12, lineHeight: 17, flex: 1 },
  moduleCount: { color: '#0891b2', fontWeight: '900', marginTop: 10, fontSize: 12 },
  link: { color: '#0891b2', fontWeight: '900' },
  featuredCard: {
    marginHorizontal: 16,
    marginBottom: 14,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  featuredImage: { height: 150, justifyContent: 'flex-start', alignItems: 'flex-start', padding: 12 },
  featuredImageRadius: { borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  featuredBadge: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 },
  featuredBadgeText: { color: '#ffffff', fontWeight: '900', fontSize: 12 },
  featuredBody: { padding: 14 },
  featuredTitle: { color: '#0f172a', fontWeight: '900', fontSize: 18, marginBottom: 4 },
  featuredSubtitle: { color: '#0891b2', fontWeight: '800', marginBottom: 8 },
  featuredDescription: { color: '#475569', lineHeight: 20 },
});
