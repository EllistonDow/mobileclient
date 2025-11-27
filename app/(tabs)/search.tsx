import { useMemo, useState } from 'react';
import { Search as SearchIcon } from '@tamagui/lucide-icons';
import { ActivityIndicator, FlatList, RefreshControl, View } from 'react-native';
import { Button, Card, H2, Input, Paragraph, XStack, YStack } from 'tamagui';
import { useRouter } from 'expo-router';
import { useProducts } from '@/src/features/catalog/hooks/useProducts';
import { ProductCard } from '@/src/features/catalog/components/ProductCard';
import { defaultSortOptions } from '@/src/features/catalog/constants/sortOptions';
import { SortChips } from '@/src/features/catalog/components/SortChips';

export default function SearchScreen() {
  const router = useRouter();
  const [value, setValue] = useState('');
  const [sortIndex, setSortIndex] = useState(0);
  const sortConfig = defaultSortOptions[sortIndex] ?? defaultSortOptions[0];
  const filters = useMemo(
    () => ({
      search: value.trim() || undefined,
      sortField: sortConfig.field,
      sortDirection: sortConfig.direction,
      pageSize: 24,
    }),
    [value, sortConfig.field, sortConfig.direction],
  );
  const {
    products,
    isFetching,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useProducts(filters);

  return (
    <YStack flex={1} padding={24} gap="$4">
      <H2>Search</H2>
      <XStack alignItems="center" borderRadius="$4" backgroundColor="$gray2" paddingRight="$3" paddingLeft="$3">
        <Input
          flex={1}
          value={value}
          onChangeText={setValue}
          placeholder="Search the entire catalog"
          size="$5"
          borderWidth={0}
          backgroundColor="transparent"
          returnKeyType="search"
          onSubmitEditing={() => refetch()}
        />
        <Button
          size="$3"
          theme="blue"
          iconAfter={SearchIcon}
          onPress={() => refetch()}
          marginVertical={6}
        >
          Search
        </Button>
      </XStack>
      <SortChips options={defaultSortOptions} activeIndex={sortIndex} onChange={setSortIndex} />
      <FlatList
        style={{ flex: 1 }}
        data={products}
        keyExtractor={(item) => item.id}
        columnWrapperStyle={{ gap: 16 }}
        numColumns={2}
        contentContainerStyle={{ gap: 16, paddingBottom: 48 }}
        refreshControl={<RefreshControl refreshing={isFetching && !isFetchingNextPage} onRefresh={refetch} />}
        renderItem={({ item }) => (
          <ProductCard product={item} onPress={() => router.push(`/product/${item.id}`)} />
        )}
        ListEmptyComponent={
          isFetching ? (
            <View style={{ paddingVertical: 60, alignItems: 'center' }}>
              <ActivityIndicator size="large" color="#0f172a" />
            </View>
          ) : (
            <Card bordered elevate size="$4">
              <Card.Header>
                <Paragraph color="$gray10">
                  {value ? 'No products found. Try a different keyword.' : 'Start a search above to see live products.'}
                </Paragraph>
              </Card.Header>
            </Card>
          )
        }
        ListFooterComponent={
          hasNextPage ? (
            <Button
              marginTop="$3"
              disabled={isFetchingNextPage}
              onPress={() => fetchNextPage()}
            >
              {isFetchingNextPage ? 'Loading…' : 'Load more'}
            </Button>
          ) : null
        }
      />
    </YStack>
  );
}
