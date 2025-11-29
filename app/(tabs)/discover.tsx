import { ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Play, ShoppingBag } from '@tamagui/lucide-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useProducts } from '@/src/features/catalog/hooks/useProducts';
import { sampleCategories } from '@/src/mocks/sampleData';

const stories = [
  {
    title: 'Tour behind the scenes - Montreal',
    description: 'Live restock, booth build, and device prep in one recap.',
    media:
      'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1600&q=80',
  },
  {
    title: 'Pigments Lab color experiments',
    description: 'Magnum rotary performance paired with limited palettes.',
    media:
      'https://images.unsplash.com/photo-1500534314209-d1a77ae0f227?auto=format&fit=crop&w=1600&q=80',
  },
];

export default function DiscoverScreen() {
  const router = useRouter();
  const heroCategory = sampleCategories[0];
  const { products } = useProducts({ pageSize: 4 });
  const featured = useMemo(() => products.slice(0, 4), [products]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#030712' }}
      contentContainerStyle={{ padding: 20, paddingBottom: 180, gap: 24 }}
    >
      <Text style={styles.heading}>Discover</Text>
      {stories.map((story) => (
        <ImageBackground key={story.title} source={{ uri: story.media }} style={styles.story} imageStyle={styles.storyImage}>
          <View style={styles.storyOverlay} />
          <View style={styles.storyContent}>
            <Text style={styles.storyTitle}>{story.title}</Text>
            <Text style={styles.storyDescription}>{story.description}</Text>
            <Pressable style={styles.storyButton}>
              <Play size={16} color="#030712" />
              <Text style={styles.storyButtonText}>Coming soon</Text>
            </Pressable>
          </View>
        </ImageBackground>
      ))}

      <View style={{ gap: 6 }}>
        <Text style={styles.sectionEyebrow}>Featured category</Text>
        <Text style={styles.sectionTitle}>Explore {heroCategory.name}</Text>
        <Text style={styles.sectionCopy}>{heroCategory.description}</Text>
        <Pressable style={styles.linkButton} onPress={() => router.push(`/category/${heroCategory.id}`)}>
          <ShoppingBag size={16} color="#38bdf8" />
          <Text style={styles.linkButtonText}>View category</Text>
        </Pressable>
      </View>

      <View style={styles.productRow}>
        {featured.map((product) => (
          <Pressable key={product.id} style={styles.productCard} onPress={() => router.push(`/product/${product.id}`)}>
            <ImageBackground
              source={{ uri: product.image ?? 'https://images.unsplash.com/photo-1514996937319-344454492b37?auto=format&fit=crop&w=800&q=80' }}
              style={styles.productImage}
              imageStyle={{ borderRadius: 16 }}
            />
            <Text numberOfLines={1} style={styles.productTitle}>
              {product.name}
            </Text>
            <Text style={styles.productPrice}>
              {product.currency ?? 'CAD'} {product.price?.toFixed(2) ?? '--'}
            </Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  heading: {
    color: '#f8fafc',
    fontSize: 28,
    fontWeight: '700',
  },
  story: {
    borderRadius: 28,
    overflow: 'hidden',
    minHeight: 200,
  },
  storyImage: {
    borderRadius: 28,
  },
  storyOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(2,6,23,0.45)',
  },
  storyContent: {
    padding: 20,
    gap: 8,
  },
  storyTitle: {
    color: '#f8fafc',
    fontSize: 20,
    fontWeight: '700',
  },
  storyDescription: {
    color: '#e2e8f0',
  },
  storyButton: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    backgroundColor: '#bae6fd',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  storyButtonText: {
    color: '#030712',
    fontWeight: '600',
  },
  sectionEyebrow: {
    color: '#38bdf8',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  sectionTitle: {
    color: '#f8fafc',
    fontSize: 22,
    fontWeight: '700',
  },
  sectionCopy: {
    color: '#cbd5f5',
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  linkButtonText: {
    color: '#38bdf8',
    fontWeight: '600',
  },
  productRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  productCard: {
    width: '47%',
    borderRadius: 20,
    backgroundColor: '#0f172a',
    padding: 12,
    gap: 8,
  },
  productImage: {
    height: 110,
  },
  productTitle: {
    color: '#f8fafc',
    fontWeight: '600',
  },
  productPrice: {
    color: '#38bdf8',
    fontWeight: '700',
  },
});
