import { useEffect, useMemo, useState, useCallback } from 'react';
import { ActivityIndicator, Alert, ImageBackground, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions, Animated, Dimensions, type ViewStyle } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { BlurView } from 'expo-blur';
import { Package, Phone, ShieldCheck, ShoppingBag, Truck, CheckCircle2, Star, Heart } from '@tamagui/lucide-icons';
import { Button, Card, Paragraph, XStack, YStack } from 'tamagui';
import { useProduct } from '@/src/features/catalog/hooks/useProduct';
import { useCartStore } from '@/src/state/useCartStore';
import type { Product } from '@/src/api/magentoClient';

const fallbackImage = 'https://images.unsplash.com/photo-1514996937319-344454492b37?auto=format&fit=crop&w=1200&q=80';
const stripHtml = (value?: string) => (value ? value.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim() : '');
const MIN_QTY = 1;
const MAX_QTY = 99;
const SCREEN_WIDTH = Dimensions.get('window').width;

const normalizeAttributeCode = (code?: string) => code?.trim().toLowerCase().replace(/[\s-]+/g, '_');

const getVariantAttributeValue = (variant: Product, attributeCode?: string) => {
  if (!attributeCode) return undefined;
  const normalized = normalizeAttributeCode(attributeCode);
  return (
    (normalized && variant.attributes?.[normalized]) ??
    variant.attributes?.[attributeCode] ??
    (attributeCode ? variant.attributes?.[attributeCode.toLowerCase()] : undefined)
  );
};

const serviceTiles = [
  { icon: ShieldCheck, title: 'Sterile', desc: 'Gamma sterilized' },
  { icon: Truck, title: '48h Ship', desc: 'Fast dispatch' },
  { icon: Phone, title: 'Support', desc: '24/7 Wholesale' },
];

const productHeaderStyle: ViewStyle = {
  backgroundColor: 'rgba(2,6,23,0.65)',
  borderBottomColor: 'rgba(148,163,184,0.25)',
  borderBottomWidth: StyleSheet.hairlineWidth,
};

const InfoCard = ({ title, body, icon: Icon }: { title: string; body: string; icon: any }) => (
  <Card padding="$4" borderRadius={20} bordered borderColor="#e2e8f0" backgroundColor="#f8fafc">
    <XStack gap="$3" alignItems="flex-start">
      <View style={styles.iconBox}>
        <Icon color="#0ea5e9" size={24} />
      </View>
      <YStack flex={1} gap="$1">
        <Paragraph fontWeight="700" color="#0f172a">{title}</Paragraph>
        <Paragraph size="$2" color="#64748b">{body}</Paragraph>
      </YStack>
    </XStack>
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
  const itemCount = useCartStore((state) => state.items.reduce((sum, line) => sum + line.quantity, 0));

  const configurableOptions = data?.configurableOptions ?? [];
  const variants = data?.variants ?? [];
  const [selectedOptions, setSelectedOptions] = useState<Record<string, number>>({});
  const [quantity, setQuantity] = useState(1);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const addButtonScale = useMemo(() => new Animated.Value(1), []);

  useEffect(() => {
    if (!configurableOptions.length) {
      setSelectedOptions({});
      return;
    }
    const defaults: Record<string, number> = {};
    const baseVariant = variants.find((variant) => variant.in_stock !== false) ?? variants[0];
    configurableOptions.forEach((option) => {
      if (!option.attributeCode) return;
      let assigned: number | undefined;
      if (baseVariant) {
        const variantValue = getVariantAttributeValue(baseVariant, option.attributeCode);
        if (variantValue !== undefined) {
          const asNumber = Number(variantValue);
          if (Number.isFinite(asNumber)) {
            assigned = asNumber;
          }
        }
      }
      if (assigned === undefined) {
        const first = option.values?.[0];
        if (first) {
          assigned = first.valueIndex;
        }
      }
      if (assigned !== undefined) {
        defaults[option.attributeCode] = assigned;
      }
    });
    setSelectedOptions((prev) => {
      const hasSame = Object.keys(defaults).every((key) => defaults[key] === prev[key]);
      if (hasSame && Object.keys(defaults).length === Object.keys(prev).length) {
        return prev;
      }
      return defaults;
    });
  }, [configurableOptions, variants]);

  useEffect(() => {
    if (productId) {
      console.log('[product] loading', productId);
    }
  }, [productId]);

  const activeVariant = useMemo(() => {
    if (!configurableOptions.length || !variants.length) return null;
    return variants.find((variant) =>
      configurableOptions.every((option) => {
        if (!option.attributeCode) return true;
        const expected = selectedOptions[option.attributeCode];
        if (expected === undefined) return false;
        const value = getVariantAttributeValue(variant, option.attributeCode);
        return value === String(expected);
      }),
    );
  }, [configurableOptions, variants, selectedOptions]);

  const displayProduct: Product | null = (activeVariant ?? data) ?? null;
  const gallery = displayProduct?.gallery ?? data?.gallery ?? [];
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const priceValue = displayProduct?.price ?? data?.price ?? 0;
  const currencyValue = displayProduct?.currency ?? data?.currency ?? 'CAD';

  useEffect(() => {
    setQuantity(MIN_QTY);
  }, [displayProduct?.id]);

  useEffect(() => {
    const initialImage = gallery[0] ?? displayProduct?.image ?? data?.image ?? fallbackImage;
    setActiveImage(initialImage);
  }, [gallery, displayProduct?.image, data?.image]);

  const changeQuantity = (delta: number) => {
    setQuantity((prev) => {
      const next = prev + delta;
      if (next < MIN_QTY) return MIN_QTY;
      if (next > MAX_QTY) return MAX_QTY;
      return next;
    });
  };

  const isOptionValueAvailable = useCallback(
    (optionCode?: string, valueIndex?: number) => {
      if (!optionCode || valueIndex === undefined) return true;
      if (!variants.length) return true;
      const expectedValue = String(valueIndex);
      return variants.some((variant) => {
        const currentValue = getVariantAttributeValue(variant, optionCode);
        if (currentValue !== expectedValue) {
          return false;
        }
        return configurableOptions.every((option) => {
          if (!option.attributeCode || option.attributeCode === optionCode) {
            return true;
          }
          const selectedValue = selectedOptions[option.attributeCode];
          if (selectedValue === undefined) {
            return true;
          }
          const variantValue = getVariantAttributeValue(variant, option.attributeCode);
          return variantValue === String(selectedValue);
        });
      });
    },
    [configurableOptions, selectedOptions, variants],
  );

  const handleAddToCart = () => {
    // Trigger animation
    Animated.sequence([
      Animated.timing(addButtonScale, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(addButtonScale, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    // Show success state
    setIsAddingToCart(true);
    if (!displayProduct) {
      return;
    }
    const configurableSelections = configurableOptions
      .map((option) => {
        if (!option.attributeId || !option.attributeCode) {
          return null;
        }
        const valueIndex = selectedOptions[option.attributeCode];
        if (valueIndex === undefined) {
          return null;
        }
        return {
          optionId: option.attributeId,
          optionValue: valueIndex,
        };
      })
      .filter((entry): entry is { optionId: string; optionValue: number } => Boolean(entry));
    const parentSku = data?.sku ?? displayProduct.sku ?? displayProduct.id;
    addToCart(displayProduct, quantity, {
      parentSku,
      configurableSelections: configurableSelections.length ? configurableSelections : undefined,
    });
    
    // Reset after 2 seconds
    setTimeout(() => {
      setIsAddingToCart(false);
    }, 2000);

    Alert.alert('Added to cart', 'Review your cart before checkout.');
  };

  if (isLoading || isFetching) {
    return (
    <YStack flex={1} alignItems="center" justifyContent="center" gap="$3">
      <ActivityIndicator size="large" color="#0f172a" />
      <Paragraph>Loading product...</Paragraph>
    </YStack>
    );
  }

  if (isError || !data || !displayProduct) {
    return (
      <YStack flex={1} alignItems="center" justifyContent="center" gap="$3" padding="$4">
        <Paragraph fontWeight="700">We couldn't load this product.</Paragraph>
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
  const description = stripHtml(displayProduct.short_description) ?? '';
  const productTitle = displayProduct.name ?? data?.name ?? 'Product';

  return (
    <>
      <Stack.Screen
        options={{
          headerTitle: productTitle,
          headerBackTitleVisible: false,
          headerTintColor: '#f8fafc',
          headerTitleStyle: {
            fontSize: 16,
            fontWeight: '700',
          },
          headerStyle: productHeaderStyle as any,
          headerBackground: () => (
            <BlurView intensity={70} tint="dark" style={StyleSheet.absoluteFill} />
          ),
          headerRight: () => (
            <Pressable style={styles.headerBagButton} onPress={() => router.push('/cart' as never)}>
              <ShoppingBag color="#0f172a" size={20} />
              {itemCount > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{Math.min(itemCount, 99)}</Text>
                </View>
              ) : null}
            </Pressable>
          ),
        }}
      />
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        {/* Hero Image Section */}
        <View style={styles.heroWrapper}>
          <ImageBackground
            source={{ uri: activeImage ?? fallbackImage }}
            style={[styles.heroImage, { height: imageSize + 40 }]}
            imageStyle={{ borderRadius: 28 }}
          >
            <View style={styles.heroOverlay} />
            <Pressable style={styles.wishlistButton}>
              <Heart size={20} color="#fff" fill="#fff" />
            </Pressable>
          </ImageBackground>

          {/* Thumbnail Gallery */}
          {gallery.length > 1 ? (
            <View style={styles.thumbnailContainer}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.thumbnailRow}
                snapToInterval={88}
                decelerationRate="fast"
              >
                {gallery.map((imageUrl, index) => {
                  const active = imageUrl === activeImage;
                  return (
                    <Pressable 
                      key={`${imageUrl}-${index}`} 
                      onPress={() => setActiveImage(imageUrl)}
                      style={[styles.thumbnail, active && styles.thumbnailActive]}
                    >
                      <ImageBackground
                        source={{ uri: imageUrl }}
                        style={styles.thumbnailImage}
                        imageStyle={{ borderRadius: 12 }}
                      />
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}
        </View>

        <YStack padding={20} gap="$5">
        {/* Product Header */}
        <YStack gap="$2">
          <Text style={styles.productTitle}>{displayProduct.name ?? data?.name ?? 'Product'}</Text>
          <XStack gap="$2" alignItems="center">
            <XStack alignItems="center" gap="$1">
              <Star size={16} color="#fbbf24" fill="#fbbf24" />
              <Paragraph size="$2" fontWeight="600">4.8</Paragraph>
              <Paragraph size="$2" color="#94a3b8">(124 reviews)</Paragraph>
            </XStack>
          </XStack>
        </YStack>

        {/* Price and Stock */}
        <Card padding="$4" borderRadius={20} backgroundColor="#f0f9ff" borderColor="#bae6fd" borderWidth={1}>
          <XStack justifyContent="space-between" alignItems="center">
            <YStack gap="$1">
              <Paragraph size="$2" color="#64748b" fontWeight="600">Current Price</Paragraph>
              <Text style={styles.priceValue}>
                {currencyValue} {priceValue.toFixed(2)}
              </Text>
            </YStack>
            <View style={styles.stockBadge}>
              <Paragraph size="$2" color="#10b981" fontWeight="700">In Stock</Paragraph>
            </View>
          </XStack>
        </Card>

        {/* Quick Description */}
        {description ? (
          <Card padding="$3" borderRadius={16} backgroundColor="#f8fafc">
            <Paragraph size="$3" color="#475569" lineHeight={20}>
              {description}
            </Paragraph>
          </Card>
        ) : null}

        {configurableOptions.length ? (
          <View style={{ gap: 16 }}>
            <Text style={styles.sectionTitle}>Options</Text>
            {configurableOptions.map((option) => (
              <View key={option.attributeCode ?? option.attributeId} style={styles.optionGroup}>
                <Text style={styles.optionLabel}>{option.label}</Text>
                <View style={styles.optionValues}>
                  {option.values?.map((value) => {
                    const active = option.attributeCode
                      ? selectedOptions[option.attributeCode] === value.valueIndex
                      : false;
                    const isAvailable = isOptionValueAvailable(option.attributeCode, value.valueIndex);
                    return (
                      <Pressable
                        key={value.valueIndex}
                        disabled={!isAvailable}
                        style={[
                          styles.optionChip,
                          active && styles.optionChipActive,
                          !isAvailable && styles.optionChipDisabled,
                        ]}
                        onPress={() => {
                          if (!option.attributeCode || !isAvailable) {
                            return;
                          }
                          setSelectedOptions((prev) => {
                            const current = prev[option.attributeCode!];
                            if (current === value.valueIndex) {
                              const next = { ...prev };
                              delete next[option.attributeCode!];
                              return next;
                            }
                            return { ...prev, [option.attributeCode!]: value.valueIndex };
                          });
                        }}
                      >
                        <Text
                          style={[
                            styles.optionChipText,
                            active && styles.optionChipTextActive,
                            !isAvailable && styles.optionChipTextDisabled,
                          ]}
                        >
                          {value.label ?? value.valueIndex}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
            {(displayProduct.sku || displayProduct.in_stock !== undefined) && (
              <YStack gap="$2">
                <View style={styles.optionDivider} />
                {displayProduct.sku ? (
                  <View style={styles.detailRowCompact}>
                    <Paragraph color="#64748b" size="$2">SKU</Paragraph>
                    <Paragraph fontWeight="600" size="$2">{displayProduct.sku}</Paragraph>
                  </View>
                ) : null}
                <View style={styles.detailRowCompact}>
                  <Paragraph color="#64748b" size="$2">Availability</Paragraph>
                  <Paragraph
                    fontWeight="600"
                    size="$2"
                    color={displayProduct.in_stock === false ? '#f97316' : '#10b981'}
                  >
                    {displayProduct.in_stock === false ? 'Backorder' : 'Ready to ship'}
                  </Paragraph>
                </View>
                <View style={styles.optionDivider} />
              </YStack>
            )}
          </View>
        ) : null}

        <Card padding="$2" borderRadius={18} borderWidth={1} borderColor="#e2e8f0" backgroundColor="#fff" gap="$2">
          <XStack gap="$3" alignItems="center">
            <View style={styles.qtyControlInline}>
              <Pressable
                style={[styles.qtyButton, quantity <= MIN_QTY && styles.qtyButtonDisabled]}
                onPress={() => changeQuantity(-1)}
                disabled={quantity <= MIN_QTY}
              >
                <Text style={styles.qtyButtonText}>−</Text>
              </Pressable>
              <Text style={styles.qtyValue}>{quantity}</Text>
              <Pressable
                style={[styles.qtyButton, quantity >= MAX_QTY && styles.qtyButtonDisabled]}
                onPress={() => changeQuantity(1)}
                disabled={quantity >= MAX_QTY}
              >
                <Text style={styles.qtyButtonText}>+</Text>
              </Pressable>
            </View>
            <Animated.View style={{ flex: 1, transform: [{ scale: addButtonScale }] }}>
              <Button
                size="$5"
                icon={isAddingToCart ? CheckCircle2 : ShoppingBag}
                onPress={handleAddToCart}
                backgroundColor={isAddingToCart ? '#10b981' : '#0ea5e9'}
                width="100%"
              >
                {isAddingToCart ? 'Added to cart!' : 'Add to cart'}
              </Button>
            </Animated.View>
          </XStack>
        </Card>

        {/* Service Features */}
        <YStack gap="$3">
          <Text style={styles.sectionTitle}>Why choose this</Text>
          <XStack gap="$2" flexWrap="wrap">
            {serviceTiles.map((tile) => (
              <View key={tile.title} style={styles.featureTile}>
                <View style={styles.featureIcon}>
                  <tile.icon color="#0ea5e9" size={20} />
                </View>
                <Text style={styles.featureTitle}>{tile.title}</Text>
                <Paragraph size="$2" color="#64748b" textAlign="center">{tile.desc}</Paragraph>
              </View>
            ))}
          </XStack>
        </YStack>

        {/* Details Section */}
        <YStack gap="$3">
          <Text style={styles.sectionTitle}>Product Details</Text>
          {displayProduct.sku && (
            <View style={styles.detailRow}>
              <Paragraph color="#64748b" size="$2">SKU</Paragraph>
              <Paragraph fontWeight="600" size="$2">{displayProduct.sku}</Paragraph>
            </View>
          )}
          <View style={styles.detailRow}>
            <Paragraph color="#64748b" size="$2">Availability</Paragraph>
            <Paragraph fontWeight="600" size="$2" color="#10b981">Ready to ship</Paragraph>
          </View>
        </YStack>

        {/* Info Cards */}
        <YStack gap="$3">
          <Text style={styles.sectionTitle}>Assurance</Text>
          <InfoCard
            title="Sterile & Certified"
            body="Gamma sterilized lots with traceable batch IDs for complete safety."
            icon={ShieldCheck}
          />
          <InfoCard
            title="Fast Fulfillment"
            body="Ships from Calgary or Toronto hubs with real-time ShipStation tracking."
            icon={Truck}
          />
          <InfoCard
            title="Expert Support"
            body="Dedicated team responds to buying and training requests 24/7."
            icon={Phone}
          />
        </YStack>
      </YStack>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  headerBagButton: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 999,
    backgroundColor: '#0ea5e9',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  
  // Hero Section
  heroWrapper: {
    marginBottom: 12,
    gap: 12,
  },
  heroImage: {
    width: '100%',
    justifyContent: 'flex-end',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.25)',
  },
  wishlistButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  
  // Thumbnails
  thumbnailContainer: {
    paddingHorizontal: 20,
  },
  thumbnailRow: {
    gap: 8,
    paddingVertical: 4,
  },
  thumbnail: {
    width: 80,
    height: 80,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  thumbnailImage: {
    flex: 1,
  },
  thumbnailActive: {
    borderColor: '#0ea5e9',
  },
  
  // Product Info
  productTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0f172a',
    lineHeight: 36,
  },
  
  stockBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#ecfdf5',
  },
  
  priceValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#0ea5e9',
  },
  
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  
  // Quantity Control
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 16,
  },
  qtyControlInline: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 12,
  },
  qtyButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyButtonDisabled: {
    opacity: 0.35,
  },
  qtyButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
  },
  qtyValue: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    minWidth: 32,
    textAlign: 'center',
  },
  
  // Options
  optionGroup: {
    gap: 10,
  },
  optionLabel: {
    color: '#0f172a',
    fontSize: 14,
    fontWeight: '600',
  },
  optionValues: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  optionChipActive: {
    backgroundColor: '#0f172a',
    borderColor: '#0f172a',
  },
  optionChipDisabled: {
    borderColor: '#cbd5f5',
    backgroundColor: '#f8fafc',
    opacity: 0.6,
  },
  optionChipText: {
    color: '#0f172a',
    fontSize: 13,
    fontWeight: '600',
  },
  optionChipTextActive: {
    color: '#fff',
  },
  optionChipTextDisabled: {
    color: '#94a3b8',
  },
  
  // Features
  featureTile: {
    flex: 1,
    minWidth: '30%',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#f0f9ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
  },
  
  // Details
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  detailRowCompact: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  optionDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#e2e8f0',
    marginVertical: 4,
    opacity: 0.7,
  },
  
  // Icon Box
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#f0f9ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
