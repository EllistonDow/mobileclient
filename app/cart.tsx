import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Paragraph, XStack, YStack } from 'tamagui';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Minus, Plus, Trash2 } from '@tamagui/lucide-icons';
import { useCartStore } from '@/src/state/useCartStore';

export default function CartScreen() {
  const router = useRouter();
  const { items, setQuantity, removeFromCart, clearCart } = useCartStore();
  const total = useMemo(
    () =>
      items.reduce((sum, line) => sum + (line.product.price ?? 0) * line.quantity, 0),
    [items],
  );
  const currency = items[0]?.product.currency ?? 'CAD';

  const handleCheckout = () => {
    Alert.alert('Checkout', '下单功能即将上线，当前为演示购物袋。');
  };

  if (!items.length) {
    return (
      <ScrollView contentContainerStyle={styles.emptyState}>
        <YStack gap="$3" alignItems="center">
          <Text style={styles.emptyTitle}>购物袋是空的</Text>
          <Paragraph color="#64748b" textAlign="center">
            去逛逛 12 大分类，挑选需要的 SKU。
          </Paragraph>
          <Button onPress={() => router.push('/(tabs)/menu' as never)}>浏览目录</Button>
        </YStack>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 160 }}>
      <Text style={styles.title}>购物袋（{items.length}）</Text>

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
                  {currency} {(line.product.price ?? 0).toFixed(2)} × {line.quantity}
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

      <Card padding="$4" borderRadius={24} backgroundColor="#0f172a" gap="$3">
        <XStack justifyContent="space-between" alignItems="center">
          <Paragraph color="#94a3b8">商品总计</Paragraph>
          <Text style={styles.totalValue}>
            {currency} {total.toFixed(2)}
          </Text>
        </XStack>
        <XStack gap="$3">
          <Button flex={1} size="$5" onPress={handleCheckout}>
            提交订单
          </Button>
          <Button
            flex={1}
            size="$5"
            variant="outlined"
            onPress={() => {
              clearCart();
              Alert.alert('已清空', '购物袋已清空。');
            }}
          >
            清空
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
});
