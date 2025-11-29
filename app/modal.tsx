import { useMemo } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, Card, Paragraph, XStack, YStack } from 'tamagui';
import { ArrowLeft } from '@tamagui/lucide-icons';
import { useOrders } from '@/src/features/orders/hooks/useOrders';
import { useShipmentTracking } from '@/src/features/orders/hooks/useShipmentTracking';

export default function ModalScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ trackingNumber?: string; orderId?: string }>();
  const trackingNumber = useMemo(
    () => (Array.isArray(params.trackingNumber) ? params.trackingNumber[0] : params.trackingNumber),
    [params.trackingNumber],
  );
  const orderId = useMemo(() => (Array.isArray(params.orderId) ? params.orderId[0] : params.orderId), [params.orderId]);
  const { data: orders } = useOrders();
  const targetOrder = orders?.find((entry) => entry.id === orderId);
  const trackingQuery = useShipmentTracking(trackingNumber);

  return (
    <View style={styles.container}>
      <XStack alignItems="center" justifyContent="space-between" marginBottom={16}>
        <Button size="$3" variant="outlined" icon={ArrowLeft} onPress={() => router.back()}>
          Back
        </Button>
        <Paragraph fontWeight="700">Shipment tracking</Paragraph>
        <View style={{ width: 90 }} />
      </XStack>

      {targetOrder ? (
        <Card padding="$4" borderRadius={24} bordered marginBottom={16}>
          <Paragraph fontWeight="700">Order #{targetOrder.id}</Paragraph>
          <Paragraph color="#475569" marginTop="$1">
            {targetOrder.currency ?? 'CAD'} {targetOrder.total?.toFixed(2) ?? '0.00'} - {targetOrder.status}
          </Paragraph>
          <Paragraph color="#94a3b8" marginTop="$2">
            Items:
          </Paragraph>
          {targetOrder.items?.map((item) => (
            <Paragraph key={item.id} color="#475569">
              {item.name} x {item.quantity}
            </Paragraph>
          ))}
        </Card>
      ) : null}

      <Card flex={1} padding="$4" borderRadius={24} bordered>
        {trackingQuery.isLoading ? (
          <View style={styles.centered}>
            <ActivityIndicator />
            <Paragraph marginTop="$2">Fetching tracking info...</Paragraph>
          </View>
        ) : trackingQuery.isError || !trackingQuery.data ? (
          <View style={styles.centered}>
            <Paragraph fontWeight="700">No tracking data yet</Paragraph>
            <Paragraph color="#475569" marginTop="$1">
              Confirm an order has been created or refresh once a label is available.
            </Paragraph>
          </View>
        ) : (
          <YStack gap="$3" flex={1}>
            <Paragraph fontWeight="700">Tracking number: {trackingQuery.data.tracking_number}</Paragraph>
            <Paragraph color="#475569">Status: {trackingQuery.data.status_description}</Paragraph>
            <Paragraph color="#94a3b8">
              Estimated delivery:
              {trackingQuery.data.estimated_delivery
                ? new Date(trackingQuery.data.estimated_delivery).toLocaleString()
                : 'Pending'}
            </Paragraph>
            <FlatList
              data={trackingQuery.data.events ?? []}
              keyExtractor={(_, index) => String(index)}
              contentContainerStyle={{ gap: 12 }}
              ListEmptyComponent={
                <Paragraph color="#94a3b8">Carrier has not returned milestones yet. Refresh shortly.</Paragraph>
              }
              renderItem={({ item }) => (
                <Card bordered borderRadius={16} padding="$3">
                  <Paragraph fontWeight="600">{item.status_description ?? 'Unknown status'}</Paragraph>
                  <Paragraph color="#475569" marginTop="$1">
                    {item.event_date ? new Date(item.event_date).toLocaleString() : 'No timestamp yet'}
                  </Paragraph>
                  <Paragraph color="#94a3b8">
                    {item.city ?? ''} {item.state ?? ''} {item.postal_code ?? ''} {item.country ?? ''}
                  </Paragraph>
                </Card>
              )}
            />
          </YStack>
        )}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    backgroundColor: '#fff',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
