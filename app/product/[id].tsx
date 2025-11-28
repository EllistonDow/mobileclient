import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, ImageBackground, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Package, Phone, ShieldCheck, ShoppingBag, Truck } from '@tamagui/lucide-icons';
import { Button, Card, Paragraph, XStack, YStack } from 'tamagui';
import { useProduct } from '@/src/features/catalog/hooks/useProduct';
import { useCartStore } from '@/src/state/useCartStore';

const fallbackImage = 'https://images.unsplash.com/photo-1514996937319-344454492b37?auto=format&fit=crop&w=1200&q=80';
const stripHtml = (value?: string) => (value ? value.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim() : '');

const serviceTiles = [
  { icon: ShieldCheck, title: 'Sterile batches', body: 'Gamma-sterilized lots with traceable batch IDs.' },
  { icon: Truck, title: '48h dispatch', body: 'Ships from Calgary/Toronto hubs with ShipStation tracking.' },
  { icon: Phone, title: 'Wholesale care', body: '专属客服实时响应采购、备货与培训需求。' },
];

const InfoCard = ({ title, body, icon: Icon }: { title: string; body: string; icon: any }) => (
  <Card padding="$4" borderRadius={24} bordered>
    <XStack gap="$2" alignItems="center">
      <Icon color="#0f172a" size={20} />
      <Paragraph fontWeight="700">{title}</Paragraph>
    </XStack>
    <Paragraph color="#475569" marginTop="$2">{body}</Paragraph>
  </Card>
);
export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const imageSize = Math.max(240, width - 40);
  const productId = useMemo(() => (Array.isArray(id) ? id[0] : id), [id]);
  const { data, isLoading, isError, error, refetch, isFetching } = useProduct(productId ?? '');
  const addToCart = useCartStore((state) => state.addToCart);

  const configurableOptions = data?.configurableOptions ?? [];
  const variants = data?.variants ?? [];
  const [selectedOptions, setSelectedOptions] = useState<Record<string, number>>({});

  useEffect(() => {
    const defaults: Record<string, number> = {};
    configurableOptions.forEach((option) => {
      const first = option.values?.[0];
      if (option.attributeCode && first) {
        defaults[option.attributeCode] = first.valueIndex;
      }
    });
    setSelectedOptions(defaults);
  }, [JSON.stringify(configurableOptions.map((opt) => opt.attributeCode))]);

  useEffect(() => {
    if (productId) {
      console.log('[product] loading', productId);
    }
  }, [productId]);

  const activeVariant = useMemo(() => {
    if (!configurableOptions.length || !variants.length) return null;
    const normalize = (code?: string) =>
      code?.trim().toLowerCase().replace(/[\s-]+/g, '_');
    return variants.find((variant) =>
      configurableOptions.every((option) => {
        if (!option.attributeCode) return true;
        const expected = selectedOptions[option.attributeCode];
        if (expected === undefined) return false;
        const normalized = normalize(option.attributeCode);
        const value =
          (normalized && variant.attributes?.[normalized]) ??
          variant.attributes?.[option.attributeCode];
        return value === String(expected);
      }),
    );
  }, [configurableOptions, variants, selectedOptions]);

  const displayProduct = activeVariant ?? data;
  const gallery = displayProduct?.gallery ?? data?.gallery ?? [];
  const [activeImage, setActiveImage] = useState<string | null>(null);

  useEffect(() => {
    const initialImage = gallery[0] ?? displayProduct?.image ?? data?.image ?? fallbackImage;
    setActiveImage(initialImage);
  }, [gallery, displayProduct?.image, data?.image]);

  if (isLoading || isFetching) {
    return (
      <YStack flex={1} alignItems="center" justifyContent="center" gap="$3">
        <ActivityIndicator size="large" color="#0f172a" />
        <Paragraph>Loading product…</Paragraph>
      </YStack>
    );
  }

  if (isError || !data || !displayProduct) {
    return (
      <YStack flex={1} alignItems="center" justifyContent="center" gap="$3" padding="$4">
        <Paragraph fontWeight="700">We couldn’t load this product.</Paragraph>
        {error instanceof Error ? <Paragraph color="$gray10">{error.message}</Paragraph> : null}
        <XStack gap="$2">
          <Button onPress={() => refetch()}>Retry</Button>
          <Button variant="outlined" onPress={() => router.back()}>
            Go back
          </Button>
        </XStack>
      </YStack>
    );
  }
  const description = stripHtml(displayProduct.short_description) || 'Product description coming soon.';

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 120 }}>
      <View style={styles.heroWrapper}>
        <ImageBackground
          source={{ uri: activeImage ?? fallbackImage }}
          style={[styles.heroImage, { height: imageSize }]}
          imageStyle={{ borderRadius: 32 }}
        />
        {gallery.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.thumbnailRow}
          >
            {gallery.map((imageUrl) => {
              const active = imageUrl === activeImage;
              return (
                <Pressable key={imageUrl} onPress={() => setActiveImage(imageUrl)}>
                  <ImageBackground
                    source={{ uri: imageUrl }}
                    style={[styles.thumbnailImage, active && styles.thumbnailActive]}
                    imageStyle={{ borderRadius: 16 }}
                  />
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </View>

      <YStack padding={20} gap="$4">
        {configurableOptions.length ? (
          <View style={{ gap: 16 }}>
            <Text style={styles.sectionTitle}>Choose configuration</Text>
            {configurableOptions.map((option) => (
              <View key={option.attributeCode ?? option.attributeId} style={styles.optionGroup}>
                <Text style={styles.optionLabel}>{option.label}</Text>
                <View style={styles.optionValues}>
                  {option.values?.map((value) => {
                    const active = option.attributeCode
                      ? selectedOptions[option.attributeCode] === value.valueIndex
                      : false;
                    return (
                      <Pressable
                        key={value.valueIndex}
                        style={[styles.optionChip, active && styles.optionChipActive]}
                        onPress={() =>
                          option.attributeCode &&
                          setSelectedOptions((prev) => ({ ...prev, [option.attributeCode!]: value.valueIndex }))
                        }
                      >
                        <Text style={[styles.optionChipText, active && styles.optionChipTextActive]}>
                          {value.label ?? value.valueIndex}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </View>
        ) : null}

        <Card padding="$4" borderRadius={24} backgroundColor="#0f172a">
          <Paragraph color="#e2e8f0" marginBottom="$2">
            {description}
          </Paragraph>
          <XStack gap="$3" flexWrap="wrap">
            <Button
              size="$5"
              icon={ShoppingBag}
              onPress={() => {
                addToCart(displayProduct, 1);
                Alert.alert('Added to cart', 'Review your cart before checkout.');
                router.push('/cart' as never);
              }}
            >
              Add to cart
            </Button>
            <Button size="$5" variant="outlined" onPress={() => router.push('/(tabs)/search' as never)}>
              Continue shopping
            </Button>
          </XStack>
        </Card>

        <YStack gap="$3">
          <InfoCard
            title="Availability"
            body={displayProduct.in_stock ? 'In stock and ready to dispatch from Calgary/Toronto.' : 'Currently on backorder – contact us to reserve batches.'}
            icon={Package}
          />
          <InfoCard
            title="Fulfillment"
            body="ShipStation tracking sync · Cross-border ready · Temperature-controlled options."
            icon={Truck}
          />
        </YStack>

        <YStack gap="$3">
          <Text style={styles.sectionTitle}>Why clinics choose this</Text>
          <View style={styles.featuresGrid}>
            {serviceTiles.map((tile) => (
              <Card key={tile.title} bordered padding="$4" borderRadius={20} style={{ flexBasis: '48%', flexGrow: 1 }}>
                <XStack gap="$2" alignItems="center">
                  <tile.icon color="#0f172a" size={20} />
                  <Paragraph fontWeight="700">{tile.title}</Paragraph>
                </XStack>
                <Paragraph color="#475569" marginTop="$2">
                  {tile.body}
                </Paragraph>
              </Card>
            ))}
          </View>
        </YStack>

        <Card padding="$4" borderRadius={24} bordered>
          <Paragraph fontWeight="700">Need help?</Paragraph>
          <Paragraph color="#4b5563" marginTop="$2">
            Connect with our wholesale team to secure stock, kitted sets, or training crates tailored to your studio build.
          </Paragraph>
          <XStack gap="$2" marginTop="$3">
            <Button size="$4" onPress={() => router.push('/account' as never)}>
              Contact support
            </Button>
            <Button size="$4" variant="outlined" onPress={() => router.push('/(tabs)/search' as never)}>
              Browse more
            </Button>
          </XStack>
        </Card>
      </YStack>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f1f5f9',
  },
  heroWrapper: {
    marginBottom: 16,
  },
  heroImage: {
    width: '100%',
    justifyContent: 'flex-end',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.55)',
  },
  thumbnailRow: {
    gap: 12,
    paddingTop: 12,
    paddingHorizontal: 4,
  },
  thumbnailImage: {
    width: 80,
    height: 80,
    marginRight: 8,
  },
  thumbnailActive: {
    borderWidth: 2,
    borderColor: '#38bdf8',
    borderRadius: 18,
  },
  heroContent: {
    padding: 24,
    gap: 8,
  },
  heroLabel: {
    color: '#cbd5f5',
    letterSpacing: 4,
    fontSize: 12,
  },
  heroTitle: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '700',
  },
  heroPrice: {
    color: '#38bdf8',
    fontSize: 24,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  optionGroup: {
    gap: 8,
  },
  optionLabel: {
    color: '#0f172a',
    fontWeight: '700',
  },
  optionValues: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cbd5f5',
  },
  optionChipActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  optionChipText: {
    color: '#0f172a',
  },
  optionChipTextActive: {
    color: '#fff',
  },
});
