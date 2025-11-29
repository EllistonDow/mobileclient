import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card, Paragraph, XStack, YStack } from 'tamagui';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Check, Minus, Plus, Trash2, X } from '@tamagui/lucide-icons';
import { useCartStore } from '@/src/state/useCartStore';
import { useAuthStore } from '@/src/state/useAuthStore';

export default function CartScreen() {
  const router = useRouter();
  const { items, setQuantity, removeFromCart, clearCart, coupon, applyCoupon, removeCoupon } = useCartStore();
  const customer = useAuthStore((state) => state.customer);
  const [promoCode, setPromoCode] = useState('');
  const [couponStatus, setCouponStatus] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);
  const [applyFeedback, setApplyFeedback] = useState<'idle' | 'success' | 'error'>('idle');
  const subtotal = useMemo(
    () =>
      items.reduce((sum, line) => sum + (line.product.price ?? 0) * line.quantity, 0),
    [items],
  );
  const currency = items[0]?.product.currency ?? 'CAD';
  const couponMeetsMinimum = coupon ? !coupon.minSubtotal || subtotal >= coupon.minSubtotal : false;
  const couponDiscount = useMemo(() => {
    if (!coupon || !couponMeetsMinimum) return 0;
    const value = coupon.type === 'percent' ? subtotal * coupon.value : coupon.value;
    return Math.min(subtotal, value);
  }, [coupon, couponMeetsMinimum, subtotal]);
  const total = Math.max(0, subtotal - couponDiscount);
  const trimmedCode = promoCode.trim();
  const canApply = Boolean(trimmedCode);

  const handleCheckout = () => {
    if (!items.length) {
      return;
    }
    if (!customer) {
      Alert.alert('Sign in required', 'Please sign in before checking out.', [
        {
          text: 'Go to Account',
          onPress: () => router.push('/account' as never),
        },
      ]);
      return;
    }
    // Navigate to checkout flow
    router.push('/checkout' as never);
  };

  const handleApplyCoupon = () => {
    if (!canApply) {
      return;
    }
    const result = applyCoupon(trimmedCode);
    setCouponStatus({ message: result.message, tone: result.success ? 'success' : 'error' });
    setApplyFeedback(result.success ? 'success' : 'error');
    if (result.success) {
      setPromoCode(trimmedCode.toUpperCase());
    }
  };

  const handleRemoveCoupon = () => {
    removeCoupon();
    setCouponStatus({ message: 'Promo code removed.', tone: 'success' });
    setApplyFeedback('idle');
  };

  if (!items.length) {
    return (
      <ScrollView contentContainerStyle={styles.emptyState}>
        <YStack gap="$3" alignItems="center">
          <Text style={styles.emptyTitle}>Your bag is empty</Text>
          <Paragraph color="#64748b" textAlign="center">
            Explore the catalog to add needles, gear, and studio essentials.
          </Paragraph>
          <Button onPress={() => router.push('/(tabs)/menu' as never)}>Browse catalog</Button>
        </YStack>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 160 }}>
      <Text style={styles.title}>Bag ({items.length})</Text>

      <View style={{ gap: 12 }}>
        {items.map((line) => (
          <Card key={line.product.id} bordered borderRadius={24} padding="$4">
            <XStack gap="$3" alignItems="center">
              <Image
                source={{ uri: line.product.image ?? 'https://images.unsplash.com/photo-1514996937319-344454492b37?auto=format&fit=crop&w=600&q=80' }}
                style={styles.lineImage}
              />
              <YStack flex={1} gap="$2">
                <Text style={styles.lineTitle}>{line.product.name}</Text>
                <Paragraph color="#64748b">SKU: {line.product.sku ?? 'N/A'}</Paragraph>
                <Paragraph fontWeight="700">
                  {currency} {(line.product.price ?? 0).toFixed(2)} x {line.quantity}
                </Paragraph>
                <XStack gap="$2" alignItems="center">
                  <QuantityButton icon={Minus} onPress={() => setQuantity(line.product.id, line.quantity - 1)} />
                  <Text style={styles.qtyText}>{line.quantity}</Text>
                  <QuantityButton icon={Plus} onPress={() => setQuantity(line.product.id, line.quantity + 1)} />
                  <Pressable onPress={() => removeFromCart(line.product.id)} style={styles.removeButton}>
                    <Trash2 size={16} color="#ef4444" />
                  </Pressable>
                </XStack>
              </YStack>
            </XStack>
          </Card>
        ))}
      </View>

      <Card padding="$4" borderRadius={24} gap="$3" bordered>
        <Text style={styles.sectionLabel}>Promo code</Text>
        <View style={styles.couponField}>
          <TextInput
            value={promoCode}
            placeholder="Enter code"
            autoCapitalize="characters"
            style={styles.couponInput}
            placeholderTextColor="#94a3b8"
            onChangeText={(value) => {
              setPromoCode(value);
              setApplyFeedback('idle');
              setCouponStatus(null);
            }}
          />
          <Pressable
            accessibilityRole="button"
            onPress={handleApplyCoupon}
            disabled={!canApply}
            style={[
              styles.applyButton,
              !canApply && styles.applyButtonDisabled,
              canApply && applyFeedback === 'idle' && styles.applyButtonReady,
              applyFeedback === 'success' && styles.applyButtonSuccess,
              applyFeedback === 'error' && styles.applyButtonError,
            ]}
          >
            {applyFeedback === 'success' ? (
              <Check color="#fff" size={18} />
            ) : applyFeedback === 'error' ? (
              <X color="#fff" size={18} />
            ) : (
              <Text style={styles.applyLabel}>Apply</Text>
            )}
          </Pressable>
        </View>
        {coupon ? (
          <View style={styles.appliedCoupon}>
            <View style={{ flex: 1 }}>
              <Text style={styles.couponLabel}>{coupon.label}</Text>
              <Paragraph size="$2" color="#64748b">
                {coupon.description}
              </Paragraph>
              {coupon && coupon.minSubtotal && !couponMeetsMinimum ? (
                <Paragraph size="$2" style={styles.couponWarning}>
                  Add {currency} {(coupon.minSubtotal - subtotal).toFixed(2)} more to keep this discount.
                </Paragraph>
              ) : null}
            </View>
            <Button size="$3" variant="outlined" onPress={handleRemoveCoupon}>
              Remove
            </Button>
          </View>
        ) : null}
        {couponStatus ? (
          <Paragraph
            size="$2"
            style={couponStatus.tone === 'success' ? styles.feedbackSuccess : styles.feedbackError}
          >
            {couponStatus.message}
          </Paragraph>
        ) : null}
      </Card>

      <Card padding="$4" borderRadius={24} backgroundColor="#0f172a" gap="$3">
        <YStack gap="$2">
          <View style={styles.summaryRow}>
            <Paragraph color="#94a3b8">Subtotal</Paragraph>
            <Text style={styles.totalValue}>
              {currency} {subtotal.toFixed(2)}
            </Text>
          </View>
          {coupon && couponDiscount > 0 ? (
            <View style={styles.summaryRow}>
              <Paragraph color="#94a3b8">Promo ({coupon.code})</Paragraph>
              <Text style={[styles.totalValue, styles.discountValue]}>
                − {currency} {couponDiscount.toFixed(2)}
              </Text>
            </View>
          ) : null}
          <View style={styles.summaryRow}>
            <Paragraph color="#cbd5f5">Estimated total</Paragraph>
            <Text style={styles.totalValue}>
              {currency} {total.toFixed(2)}
            </Text>
          </View>
        </YStack>
        <XStack gap="$3">
          <Button flex={1} size="$5" onPress={handleCheckout}>
            Checkout
          </Button>
          <Button
            flex={1}
            size="$5"
            variant="outlined"
            borderColor="#475569"
            color="#f8fafc"
            onPress={() => {
              clearCart();
              Alert.alert('Cleared', 'Your bag has been emptied.');
              setPromoCode('');
              setApplyFeedback('idle');
              setCouponStatus(null);
            }}
          >
            Clear
          </Button>
        </XStack>
      </Card>
    </ScrollView>
  );
}

const QuantityButton = ({ icon: Icon, onPress }: { icon: any; onPress: () => void }) => (
  <Pressable style={styles.qtyButton} onPress={onPress}>
    <Icon size={16} color="#0f172a" />
  </Pressable>
);

const styles = StyleSheet.create({
  emptyState: {
    flexGrow: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0f172a',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  lineImage: {
    width: 72,
    height: 72,
    borderRadius: 18,
    backgroundColor: '#e2e8f0',
  },
  lineTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  couponField: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
    paddingLeft: 16,
  },
  couponInput: {
    flex: 1,
    paddingVertical: 12,
    paddingRight: 12,
    fontWeight: '700',
    color: '#0f172a',
    letterSpacing: 1,
  },
  appliedCoupon: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 12,
    paddingTop: 8,
  },
  couponLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  couponWarning: {
    color: '#f97316',
    marginTop: 6,
  },
  feedbackSuccess: {
    color: '#22c55e',
  },
  feedbackError: {
    color: '#ef4444',
  },
  qtyButton: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: '#e0f2fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    minWidth: 24,
    textAlign: 'center',
    fontWeight: '600',
  },
  removeButton: {
    marginLeft: 8,
    padding: 6,
    borderRadius: 999,
    backgroundColor: '#fee2e2',
  },
  totalValue: {
    color: '#f8fafc',
    fontSize: 20,
    fontWeight: '700',
  },
  discountValue: {
    color: '#34d399',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  applyButton: {
    height: 44,
    minWidth: 80,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    backgroundColor: '#cbd5f5',
  },
  applyButtonDisabled: {
    backgroundColor: '#cbd5f5',
  },
  applyButtonReady: {
    backgroundColor: '#22c55e',
  },
  applyButtonSuccess: {
    backgroundColor: '#16a34a',
  },
  applyButtonError: {
    backgroundColor: '#ef4444',
  },
  applyLabel: {
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: '#fff',
    letterSpacing: 1,
  },
});
