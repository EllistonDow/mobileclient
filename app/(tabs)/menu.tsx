import { useMemo, useState } from 'react';
import { ImageBackground, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronDown } from '@tamagui/lucide-icons';
import { useCategories } from '@/src/features/catalog/hooks/useCategories';
import { sampleCategories } from '@/src/mocks/sampleData';

const fallbackImage = 'https://images.unsplash.com/photo-1514996937319-344454492b37?auto=format&fit=crop&w=800&q=80';

export default function MenuScreen() {
  const router = useRouter();
  const { data, isLoading } = useCategories();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [filter, setFilter] = useState('');
  const categories = data?.length ? data : sampleCategories;
  const visibleCategories = useMemo(() => {
    if (!filter.trim()) return categories;
    const keyword = filter.trim().toLowerCase();
    return categories.filter((cat) => cat.name.toLowerCase().includes(keyword));
  }, [categories, filter]);

  const toggleExpand = (id: string) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#050816' }}
      contentContainerStyle={{ padding: 20, paddingBottom: 180, gap: 20 }}
    >
      <View>
        <Text style={styles.heading}>Full catalog</Text>
        <Text style={styles.subheading}>Live Magento 2.4.8 category tree.</Text>
        <View style={styles.searchInputWrap}>
          <TextInput
            value={filter}
            onChangeText={setFilter}
            placeholder="Filter by keyword"
            placeholderTextColor="#94a3b8"
            style={styles.searchInput}
          />
        </View>
      </View>

      {isLoading ? (
        <View style={styles.loadingCard}>
          <Text style={styles.loadingText}>Syncing Magento categories...</Text>
        </View>
      ) : null}

      <View style={{ gap: 12 }}>
        {visibleCategories.map((category) => {
          const hasChildren = (category.children?.length ?? 0) > 0;
          const hero = category.heroImage ?? fallbackImage;
          const isExpanded = expanded[category.id];
          return (
            <View key={category.id} style={styles.card}>
              <Pressable style={styles.cardHeader} onPress={() => router.push(`/category/${category.id}`)}>
                <ImageBackground source={{ uri: hero }} style={styles.cardImage} imageStyle={{ borderRadius: 16 }} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.cardTitle}>{category.name}</Text>
                  {category.description ? (
                    <Text style={styles.cardDescription} numberOfLines={2}>
                      {category.description}
                    </Text>
                  ) : null}
                </View>
                {hasChildren ? (
                  <Pressable
                    style={styles.expandButton}
                    hitSlop={10}
                    onPress={(event) => {
                      event.stopPropagation();
                      toggleExpand(category.id);
                    }}
                  >
                    <ChevronDown color="#38bdf8" size={18} style={isExpanded ? styles.iconRotate : undefined} />
                  </Pressable>
                ) : null}
              </Pressable>
              {hasChildren && isExpanded ? (
                <View style={styles.childList}>
                  {category.children?.map((child) => (
                    <Pressable key={child.id} style={styles.childRow} onPress={() => router.push(`/category/${child.id}`)}>
                      <Text style={styles.childText}>{child.name}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  heading: {
    color: '#f8fafc',
    fontSize: 26,
    fontWeight: '700',
  },
  subheading: {
    color: '#94a3b8',
    marginTop: 4,
  },
  searchInputWrap: {
    marginTop: 12,
    borderRadius: 999,
    backgroundColor: '#0f172a',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.2)',
  },
  searchInput: {
    color: '#f8fafc',
    fontSize: 16,
  },
  loadingCard: {
    padding: 16,
    borderRadius: 20,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.2)',
  },
  loadingText: {
    color: '#94a3b8',
  },
  card: {
    borderRadius: 24,
    backgroundColor: '#0f172a',
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.2)',
  },
  cardHeader: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  cardImage: {
    width: 64,
    height: 64,
    borderRadius: 16,
  },
  cardTitle: {
    color: '#f8fafc',
    fontSize: 18,
    fontWeight: '700',
  },
  cardDescription: {
    color: '#cbd5f5',
    fontSize: 13,
  },
  expandButton: {
    padding: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(56,189,248,0.12)',
  },
  iconRotate: {
    transform: [{ rotate: '180deg' }],
  },
  childList: {
    marginLeft: 76,
    gap: 8,
  },
  childRow: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(30,41,59,0.8)',
  },
  childText: {
    color: '#e2e8f0',
  },
});
