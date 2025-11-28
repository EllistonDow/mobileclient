import { useMemo } from 'react';
import { ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCategories } from '@/src/features/catalog/hooks/useCategories';
import { sampleCategories } from '@/src/mocks/sampleData';
import { activeSite } from '@/src/sites/config';

const fallbackImage = 'https://images.unsplash.com/photo-1514996937319-344454492b37?auto=format&fit=crop&w=800&q=80';

export default function HomeScreen() {
  const router = useRouter();
  const { data } = useCategories();
  const insets = useSafeAreaInsets();
  const categories = data?.length ? data : sampleCategories;
  const grid = useMemo(() => categories.slice(0, 12), [categories]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#050816' }}
      contentContainerStyle={{ padding: 20, paddingBottom: Math.max(insets.bottom + 160, 200), gap: 24 }}
    >
      <HeroSection />
      <View style={{ gap: 12 }}>
        <Text style={styles.sectionEyebrow}>NTCA 分类矩阵</Text>
        <Text style={styles.sectionTitle}>12 大采购场景</Text>
        <Text style={styles.sectionSubtitle}>巡展/门店/工作室必须的品类都在这里。</Text>
      </View>

      <View style={styles.grid}>
        {grid.map((category) => (
          <Pressable key={category.id} style={styles.tile} onPress={() => router.push(`/category/${category.id}`)}>
            <ImageBackground source={{ uri: category.heroImage ?? fallbackImage }} style={styles.tileBg} imageStyle={styles.tileImage}>
              <View style={styles.tileOverlay} />
              <View style={styles.tileTextWrap}>
                <Text style={styles.tileTitle}>{category.name}</Text>
                {category.description ? (
                  <Text style={styles.tileDescription} numberOfLines={2}>
                    {category.description}
                  </Text>
                ) : null}
              </View>
            </ImageBackground>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const HeroSection = () => (
  <ImageBackground
    source={{ uri: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=1600&q=80' }}
    style={styles.hero}
    imageStyle={{ borderRadius: 32 }}
  >
    <View style={styles.heroOverlay} />
    <View style={styles.heroContent}>
      <Text style={styles.heroEyebrow}>{activeSite.name}</Text>
      <Text style={styles.heroTitle}>北美纹身医疗仓 · 次日补货</Text>
      <Text style={styles.heroCopy}>
        直接连通 Magento 2.4.8 库存，12 类 SKU 一键加购。
      </Text>
      <View style={styles.heroRow}>
        <Text style={styles.heroStat}>24h</Text>
        <Text style={styles.heroStatLabel}>西海岸发货</Text>
        <View style={styles.heroDivider} />
        <Text style={styles.heroStat}>500+</Text>
        <Text style={styles.heroStatLabel}>工作室客户</Text>
      </View>
    </View>
  </ImageBackground>
);

const styles = StyleSheet.create({
  hero: {
    borderRadius: 32,
    overflow: 'hidden',
    minHeight: 220,
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(2,6,23,0.45)',
  },
  heroContent: {
    padding: 24,
    gap: 8,
  },
  heroEyebrow: {
    color: '#bae6fd',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  heroTitle: {
    color: '#f8fafc',
    fontSize: 28,
    fontWeight: '700',
  },
  heroCopy: {
    color: '#e2e8f0',
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 16,
  },
  heroStat: {
    color: '#38bdf8',
    fontSize: 22,
    fontWeight: '700',
  },
  heroStatLabel: {
    color: '#cbd5f5',
    fontSize: 12,
    letterSpacing: 0.5,
  },
  heroDivider: {
    width: 1,
    height: 20,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  sectionEyebrow: {
    color: '#38bdf8',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  sectionTitle: {
    color: '#f8fafc',
    fontSize: 24,
    fontWeight: '700',
  },
  sectionSubtitle: {
    color: '#94a3b8',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  tile: {
    width: '48%',
    height: 150,
    borderRadius: 24,
    overflow: 'hidden',
  },
  tileBg: {
    flex: 1,
  },
  tileImage: {
    borderRadius: 24,
  },
  tileOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(2,6,23,0.55)',
  },
  tileTextWrap: {
    flex: 1,
    padding: 14,
    justifyContent: 'flex-end',
  },
  tileTitle: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '700',
  },
  tileDescription: {
    color: '#cbd5f5',
    fontSize: 12,
  },
});
