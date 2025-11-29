import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Paragraph, XStack, YStack } from 'tamagui';
import type { ShippingMethod } from '@/src/state/useCheckoutStore';

type ShippingMethodSelectorProps = {
  methods: ShippingMethod[];
  selectedId?: string;
  onSelect: (method: ShippingMethod) => void;
  loading?: boolean;
  onRetry?: () => void;
};

export const ShippingMethodSelector = ({
  methods,
  selectedId,
  onSelect,
  loading,
  onRetry,
}: ShippingMethodSelectorProps) => {
  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator color="#0ea5e9" />
        <Paragraph color="#64748b" marginTop={8}>
          Fetching live shipping rates...
        </Paragraph>
      </View>
    );
  }

  if (!methods.length) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Paragraph color="#64748b" textAlign="center">
          No shipping methods available for this address. Please confirm your address or try again.
        </Paragraph>
        {onRetry ? (
          <Button size="$3" marginTop="$3" onPress={onRetry}>
            Retry
          </Button>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView scrollEnabled={false}>
        <YStack gap="$3">
          {methods.map((method) => {
            const isSelected = selectedId === method.id;

            return (
              <Pressable
                key={method.id}
                onPress={() => onSelect(method)}
              >
                <Card
                  bordered
                  borderRadius={16}
                  padding="$4"
                  borderColor={isSelected ? '#0ea5e9' : '#e2e8f0'}
                  backgroundColor={isSelected ? '#f0f9ff' : '#fff'}
                  pressStyle={{ opacity: 0.8 }}
                >
                  <XStack justifyContent="space-between" alignItems="center" gap="$3">
                    <YStack flex={1} gap="$2">
                      <Text style={styles.label}>{method.label}</Text>
                      {method.detail ? (
                        <Paragraph size="$2" color="#64748b">
                          {method.detail}
                        </Paragraph>
                      ) : null}
                    </YStack>
                    <YStack alignItems="flex-end" gap="$2">
                      <Text style={styles.price}>
                        ${method.price.toFixed(2)}
                      </Text>
                      <View
                        style={[
                          styles.radio,
                          isSelected && styles.radioSelected,
                        ]}
                      >
                        {isSelected && <View style={styles.radioDot} />}
                      </View>
                    </YStack>
                  </XStack>
                </Card>
              </Pressable>
            );
          })}
        </YStack>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0f172a',
  },
  price: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: '#0ea5e9',
  },
  radioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#0ea5e9',
  },
});
