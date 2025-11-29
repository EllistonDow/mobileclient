import { useMemo, useState, useCallback } from 'react';
import { ImageBackground, Pressable, ScrollView, StyleSheet, Text, View, Image, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCategories } from '@/src/features/catalog/hooks/useCategories';
import { sampleCategories } from '@/src/mocks/sampleData';
import { activeSite } from '@/src/sites/config';

const fallbackImage = 'https://images.unsplash.com/photo-1514996937319-344454492b37?auto=format&fit=crop&w=800&q=80';
const SCREEN_WIDTH = Dimensions.get('window').width;

export default function HomeScreen() {
  const router = useRouter();
  const { data } = useCategories();
  const insets = useSafeAreaInsets();
  const [activeCarouselIndex, setActiveCarouselIndex] = useState(0);
  const categories = data?.length ? data : sampleCategories;
  
  const carouselItems = useMemo(() => categories.slice(0, 5), [categories]);
  const gridItems = useMemo(() => categories.slice(5, 12), [categories]);

  const handleCarouselScroll = useCallback((event: any) => {
    const slide = Math.round(event.nativeEvent.contentOffset.x / (SCREEN_WIDTH - 40));
    setActiveCarouselIndex(slide);
  }, []);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#050816' }}
      contentContainerStyle={{ paddingBottom: Math.max(insets.bottom + 160, 200) }}
      showsVerticalScrollIndicator={false}
    >
      {/* Featured Carousel */}
      <View style={styles.carouselContainer}>
        <ScrollView
          horizontal
          pagingEnabled
          scrollEventThrottle={16}
          onScroll={handleCarouselScroll}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20 }}
        >
          {carouselItems.map((category, index) => (
            <Pressable
              key={category.id}
              style={styles.carouselSlide}
              onPress={() => router.push(`/category/${category.id}`)}
            >
              <ImageBackground
                source={{ uri: category.heroImage ?? fallbackImage }}
                style={styles.carouselImage}
                imageStyle={{ borderRadius: 20 }}
              >
                <View style={styles.carouselOverlay} />
                <View style={styles.carouselContent}>
                  <Text style={styles.carouselBadge}>FEATURED</Text>
                  <Text style={styles.carouselTitle}>{category.name}</Text>
                </View>
              </ImageBackground>
            </Pressable>
          ))}
        </ScrollView>

        {/* Carousel Indicators */}
        <View style={styles.indicatorContainer}>
          {carouselItems.map((_, index) => (
            <View
              key={index}
              style={[
                styles.indicator,
                index === activeCarouselIndex && styles.indicatorActive,
              ]}
            />
          ))}
        </View>
      </View>

      {/* Promo Cards (Large Images) */}
      <View style={styles.promoSection}>
        <Pressable
          style={styles.promoCardLarge}
          onPress={() => router.push(`/category/${gridItems[0]?.id || 'needles'}`)}
        >
          <ImageBackground
            source={{ uri: gridItems[0]?.heroImage ?? fallbackImage }}
            style={styles.promoImage}
            imageStyle={{ borderRadius: 16 }}
          >
            <View style={styles.promoOverlay} />
            <View style={styles.promoContentLarge}>
              <Text style={styles.promoTitle}>{gridItems[0]?.name || 'Explore'}</Text>
            </View>
          </ImageBackground>
        </Pressable>

        <View style={styles.promoRow}>
          {gridItems.slice(1, 3).map((category) => (
            <Pressable
              key={category.id}
              style={styles.promoCardSmall}
              onPress={() => router.push(`/category/${category.id}`)}
            >
              <ImageBackground
                source={{ uri: category.heroImage ?? fallbackImage }}
                style={styles.promoImageSmall}
                imageStyle={{ borderRadius: 12 }}
              >
                <View style={styles.promoOverlay} />
                <View style={styles.promoContentSmall}>
                  <Text style={styles.promoTitleSmall} numberOfLines={1}>
                    {category.name}
                  </Text>
                </View>
              </ImageBackground>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Main Grid */}
      <View style={styles.gridSection}>
        <Text style={styles.sectionTitle}>Explore Categories</Text>
        <View style={styles.grid}>
          {gridItems.slice(2).map((category) => (
            <Pressable
              key={category.id}
              style={styles.gridTile}
              onPress={() => router.push(`/category/${category.id}`)}
            >
              <ImageBackground
                source={{ uri: category.heroImage ?? fallbackImage }}
                style={styles.gridImage}
                imageStyle={{ borderRadius: 16 }}
              >
                <View style={styles.gridOverlay} />
                <View style={styles.gridContent}>
                  <Text style={styles.gridTitle}>{category.name}</Text>
                </View>
              </ImageBackground>
            </Pressable>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  carouselContainer: {
    gap: 16,
    marginVertical: 20,
  },
  carouselSlide: {
    width: SCREEN_WIDTH - 40,
    height: 320,
    marginRight: 0,
  },
  carouselImage: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  carouselOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(2,6,23,0.35)',
  },
  carouselContent: {
    padding: 24,
    gap: 8,
  },
  carouselBadge: {
    color: '#0ea5e9',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  carouselTitle: {
    color: '#f8fafc',
    fontSize: 32,
    fontWeight: '800',
    lineHeight: 40,
  },
  indicatorContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#334155',
  },
  indicatorActive: {
    backgroundColor: '#0ea5e9',
    width: 24,
  },

  promoSection: {
    gap: 12,
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  promoCardLarge: {
    height: 280,
    borderRadius: 16,
    overflow: 'hidden',
  },
  promoImage: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  promoImageSmall: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  promoOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(2,6,23,0.4)',
  },
  promoContentLarge: {
    padding: 20,
    gap: 8,
  },
  promoContentSmall: {
    padding: 14,
  },
  promoTitle: {
    color: '#f8fafc',
    fontSize: 28,
    fontWeight: '800',
  },
  promoTitleSmall: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '700',
  },
  promoRow: {
    flexDirection: 'row',
    gap: 12,
  },
  promoCardSmall: {
    flex: 1,
    height: 180,
    borderRadius: 12,
    overflow: 'hidden',
  },

  gridSection: {
    paddingHorizontal: 20,
    gap: 16,
  },
  sectionTitle: {
    color: '#f8fafc',
    fontSize: 24,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  gridTile: {
    width: '48%',
    height: 180,
    borderRadius: 16,
    overflow: 'hidden',
  },
  gridImage: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(2,6,23,0.5)',
  },
  gridContent: {
    padding: 12,
  },
  gridTitle: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '700',
  },
});
