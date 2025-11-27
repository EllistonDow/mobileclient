import { useMemo, useState, useLayoutEffect, useCallback, useEffect } from 'react';
import {
  ActivityIndicator,
  LayoutAnimation,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  UIManager,
  View,
} from 'react-native';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { Button, Card, Paragraph, YStack } from 'tamagui';
import { ChevronDown } from '@tamagui/lucide-icons';
import { useCategories } from '@/src/features/catalog/hooks/useCategories';
import type { Category } from '@/src/api/zoeyClient';
import { useProducts } from '@/src/features/catalog/hooks/useProducts';
import { ProductCard } from '@/src/features/catalog/components/ProductCard';

const sortOptions = [
  { label: 'Featured', field: undefined, direction: undefined },
  { label: 'Price ↑', field: 'price', direction: 'ASC' as const },
  { label: 'Price ↓', field: 'price', direction: 'DESC' as const },
];

const findCategory = (nodes: Category[] | undefined, targetId?: string): Category | null => {
  if (!nodes?.length || !targetId) return null;
  for (const node of nodes) {
    if (node.id === targetId) return node;
    const childMatch = findCategory(node.children, targetId);
    if (childMatch) return childMatch;
  }
  return null;
};

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const navigation = useNavigation();
  if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
  const { data, isLoading } = useCategories();
  const normalizedId = Array.isArray(id) ? id[0] : id;
  const [activeSortIndex, setActiveSortIndex] = useState(0);
  const [showChildren, setShowChildren] = useState(false);

  const category = useMemo(
    () => findCategory(data, normalizedId ?? undefined),
    [data, normalizedId],
  );
  const childCategories = category?.children ?? [];
  const sortConfig = sortOptions[activeSortIndex] ?? sortOptions[0];
  const productQuery = useProducts(
    normalizedId
      ? {
          categoryId: normalizedId,
          sortField: sortConfig.field,
          sortDirection: sortConfig.direction,
        }
      : undefined,
  );
  const products = productQuery.products;

  const toggleChildren = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setShowChildren((prev) => !prev);
  }, []);

  useEffect(() => {
    setShowChildren(false);
    setActiveSortIndex(0);
  }, [normalizedId]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerTitle: () => (
        <View style={styles.headerTitleRow}>
          <Text style={styles.headerTitleText}>{category?.name ?? 'Category'}</Text>
          {childCategories.length ? (
            <Pressable
              onPress={toggleChildren}
              hitSlop={10}
              style={styles.headerDropdown}
            >
              <ChevronDown
                color="#0f172a"
                size={18}
                style={showChildren ? styles.iconRotate : undefined}
              />
            </Pressable>
          ) : null}
        </View>
      ),
      headerRight: () => null,
    });
  }, [navigation, category?.name, childCategories.length, showChildren, toggleChildren]);

  if (isLoading) {
    return (
      <YStack flex={1} alignItems="center" justifyContent="center">
        <Paragraph>Loading category…</Paragraph>
      </YStack>
    );
  }

  if (!category) {
    return (
      <YStack flex={1} alignItems="center" justifyContent="center" padding={32} gap="$4">
        <Paragraph fontWeight="700">Category unavailable</Paragraph>
        <Paragraph color="$gray10" textAlign="center">
          We couldn’t find a category for that link. Browse the catalog to continue.
        </Paragraph>
        <Button onPress={() => router.push('/shop')}>Back to shop</Button>
      </YStack>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 120 }}
      refreshControl={
        <RefreshControl
          refreshing={productQuery.isFetching && !productQuery.isFetchingNextPage}
          onRefresh={() => productQuery.refetch()}
        />
      }
    >
      {childCategories.length > 0 && showChildren ? (
        <View style={styles.childContainer}>
          {childCategories.map((child) => (
            <Pressable key={child.id} style={styles.heroChildRow} onPress={() => router.push(`/category/${child.id}`)}>
              <View style={styles.heroChildBullet} />
              <Text style={styles.heroChildText}>{child.name}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <YStack padding={24} gap="$4">
        <View style={styles.productsHeader}>
          <Text style={styles.sectionTitle}>{products.length ? `${products.length} SKUs` : 'No SKUs available'}</Text>
          {productQuery.isFetching && !productQuery.isFetchingNextPage ? <ActivityIndicator color="#0f172a" /> : null}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sortRow}
          style={{ marginBottom: 8 }}
        >
          {sortOptions.map((option, index) => {
            const active = index === activeSortIndex;
            return (
              <Pressable
                key={option.label}
                style={[styles.sortChip, active && styles.sortChipActive]}
                onPress={() => setActiveSortIndex(index)}
              >
                <Text style={[styles.sortChipText, active && styles.sortChipTextActive]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        {products.length ? (
          <View style={styles.productGrid}>
            {products.map((product) => (
              <View key={product.id} style={styles.productItem}>
                <ProductCard
                  product={product}
                  variant="compact"
                  onPress={() => router.push(`/product/${product.id}`)}
                />
              </View>
            ))}
          </View>
        ) : productQuery.isFetching ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color="#0f172a" />
          </View>
        ) : (
          <Card bordered borderRadius={24} padding="$4">
            <Paragraph fontWeight="700">No products found</Paragraph>
            <Paragraph color="$gray10" marginTop="$2">
              Try another filter or browse other collections.
            </Paragraph>
          </Card>
        )}

        {productQuery.hasNextPage ? (
          <Button
            size="$4"
            onPress={() => productQuery.fetchNextPage()}
            disabled={productQuery.isFetchingNextPage}
            theme="blue"
          >
            {productQuery.isFetchingNextPage ? 'Loading…' : 'Load more'}
          </Button>
        ) : null}

        {childCategories.length ? null : (
          <Card bordered borderRadius={24} padding="$4">
            <Paragraph fontWeight="700">No subcategories</Paragraph>
            <Paragraph color="$gray10" marginTop="$2">
              This category doesn’t provide nested menus. Use the featured products above to continue browsing.
            </Paragraph>
          </Card>
        )}
      </YStack>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f1f5f9',
  },
  productsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  childContainer: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    borderRadius: 28,
    padding: 16,
    backgroundColor: '#0f172a',
    gap: 10,
  },
  heroChildRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroChildBullet: {
    width: 6,
    height: 6,
    borderRadius: 999,
    backgroundColor: '#38bdf8',
  },
  heroChildText: {
    color: '#cbd5f5',
  },
  iconRotate: {
    transform: [{ rotate: '180deg' }],
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitleText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
  },
  headerDropdown: {
    padding: 6,
    marginRight: 0,
    borderRadius: 999,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
  },
  sortRow: {
    gap: 12,
    paddingVertical: 4,
  },
  sortChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#cbd5f5',
    backgroundColor: '#fff',
    marginRight: 12,
  },
  sortChipActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  sortChipText: {
    color: '#0f172a',
    fontWeight: '600',
  },
  sortChipTextActive: {
    color: '#f1f5f9',
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  productItem: {
    width: '48%',
  },
  loadingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
});
