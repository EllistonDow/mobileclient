import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Paragraph, XStack, YStack } from 'tamagui';
import { ChevronRight, Plus } from '@tamagui/lucide-icons';
import type { AccountAddress } from '@/src/api/magentoClient';

type AddressSelectorProps = {
  addresses: AccountAddress[];
  selectedId?: number;
  onSelect: (address: AccountAddress) => void;
  onAddNew?: () => void;
  loading?: boolean;
};

export const AddressSelector = ({
  addresses,
  selectedId,
  onSelect,
  onAddNew,
  loading,
}: AddressSelectorProps) => {
  const formatAddress = (address: AccountAddress): string => {
    const parts = [
      address.street?.[0] || '',
      address.city || '',
      address.region || '',
      address.postcode || '',
      address.country_id || '',
    ].filter(Boolean);
    return parts.join(', ');
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Paragraph>Loading addresses...</Paragraph>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView scrollEnabled={false}>
        <YStack gap="$3">
          {addresses.map((address) => {
            const isSelected = selectedId === address.id;
            const fullName = `${address.firstname || ''} ${address.lastname || ''}`.trim();

            return (
              <Pressable
                key={address.id}
                onPress={() => onSelect(address)}
                style={[
                  styles.addressCard,
                  isSelected && styles.addressCardSelected,
                ]}
              >
                <Card
                  bordered
                  borderRadius={16}
                  padding="$4"
                  borderColor={isSelected ? '#0ea5e9' : '#e2e8f0'}
                  backgroundColor={isSelected ? '#f0f9ff' : '#fff'}
                >
                  <XStack justifyContent="space-between" alignItems="flex-start" gap="$3">
                    <YStack flex={1} gap="$2">
                      <Text style={styles.name}>{fullName}</Text>
                      <Paragraph color="#64748b" size="$3">
                        {formatAddress(address)}
                      </Paragraph>
                      {address.telephone && (
                        <Paragraph color="#64748b" size="$3">
                          {address.telephone}
                        </Paragraph>
                      )}
                      {(address.default_shipping || address.default_billing) && (
                        <XStack gap="$2">
                          {address.default_shipping && (
                            <Paragraph size="$2" backgroundColor="#dbeafe" color="#0369a1" paddingHorizontal="$2" paddingVertical="$1" borderRadius={4}>
                              Default Shipping
                            </Paragraph>
                          )}
                          {address.default_billing && (
                            <Paragraph size="$2" backgroundColor="#fce7f3" color="#be185d" paddingHorizontal="$2" paddingVertical="$1" borderRadius={4}>
                              Default Billing
                            </Paragraph>
                          )}
                        </XStack>
                      )}
                    </YStack>
                    {isSelected && (
                      <View style={styles.checkmark}>
                        <ChevronRight size={20} color="#0ea5e9" />
                      </View>
                    )}
                  </XStack>
                </Card>
              </Pressable>
            );
          })}
        </YStack>
      </ScrollView>

      {onAddNew && (
        <Button
          size="$4"
          variant="outlined"
          marginTop="$4"
          onPress={onAddNew}
          icon={Plus}
        >
          Add New Address
        </Button>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  addressCard: {
  },
  addressCardSelected: {
    borderColor: '#0ea5e9',
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
  },
  checkmark: {
    width: 24,
    height: 24,
  },
});
