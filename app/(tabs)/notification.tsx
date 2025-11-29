import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { Button, Card, Paragraph, XStack, YStack } from 'tamagui';
import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Package, Truck } from '@tamagui/lucide-icons';
import { useOrders } from '@/src/features/orders/hooks/useOrders';
import { useAuthStore } from '@/src/state/useAuthStore';

export default function NotificationScreen() {
  const router = useRouter();
  const token = useAuthStore((state) => state.token);
  const { data, isLoading, refetch, isRefetching } = useOrders({
    enabled: Boolean(token),
    refetchInterval: token ? 30_000 : undefined,
  });
  useFocusEffect(
    useCallback(() => {
      if (token) {
        refetch();
      }
    }, [token, refetch]),
  );
  const orders = data ?? [];
  return (
    <ScrollView
      contentContainerStyle={{ padding: 24, gap: 16, paddingBottom: 140 }}
      refreshControl={<RefreshControl refreshing={isLoading || isRefetching} onRefresh={refetch} />}
    >
      <Text style={{ fontSize: 22, fontWeight: '700' }}>Notifications</Text>
      <Paragraph color="#475569">Stay in sync with order progress and shipment updates.</Paragraph>

      {!token ? (
        <Card bordered padding="$4" borderRadius={24}>
          <Paragraph fontWeight="700">Sign in to stay updated</Paragraph>
          <Paragraph color="#475569" marginTop="$2">
            Head to the Account tab to sign in before tracking your orders.
          </Paragraph>
        </Card>
      ) : null}

      {token && orders.length === 0 && !isLoading ? (
        <Card bordered padding="$4" borderRadius={24}>
          <Paragraph fontWeight="700">No notifications yet</Paragraph>
          <Paragraph color="#475569" marginTop="$2">
            Place an order to see live status updates here.
          </Paragraph>
        </Card>
      ) : null}

      {orders.map((order) => {
        const createdValue = order.created_at ?? (order as any).createdAt ?? '';
        const createdLabel = createdValue ? new Date(createdValue).toLocaleString() : 'Just now';
        const trackingNumber = order.tracking_number;
        return (
        <Card key={order.id} bordered padding="$4" borderRadius={24}>
          <YStack gap="$2">
            <XStack alignItems="center" gap="$2" justifyContent="space-between">
              <Paragraph fontWeight="700">Order #{order.id}</Paragraph>
              <Paragraph color="#38bdf8">{order.status}</Paragraph>
            </XStack>
            <Paragraph color="#475569">Created: {createdLabel}</Paragraph>
            <Paragraph fontWeight="700">
              {order.currency ?? 'CAD'} {order.total?.toFixed(2) ?? '0.00'}
            </Paragraph>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <StatusChip icon={Package} label={`${order.items?.length ?? 0} items`} />
              <StatusChip icon={Truck} label={order.tracking_status ?? 'Awaiting pickup'} />
            </View>
            <Button
              size="$3"
              marginTop="$2"
              onPress={() =>
                router.push({
                  pathname: '/modal',
                  params: {
                    trackingNumber: trackingNumber ?? '',
                    orderId: order.id,
                  },
                })
              }
              disabled={!trackingNumber}
            >
              View tracking
            </Button>
          </YStack>
        </Card>
      );
      })}
    </ScrollView>
  );
}

const StatusChip = ({ icon: Icon, label }: { icon: typeof Package; label: string }) => (
  <XStack
    alignItems="center"
    gap="$2"
    paddingHorizontal="$3"
    paddingVertical="$1"
    borderRadius={999}
    backgroundColor="rgba(56,189,248,0.12)"
  >
    <Icon size={14} color="#0f172a" />
    <Paragraph fontSize={12} fontWeight="600" color="#0f172a">
      {label}
    </Paragraph>
  </XStack>
);
