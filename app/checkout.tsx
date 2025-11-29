import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Card, Paragraph, XStack, YStack } from 'tamagui';
import { useRouter } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ChevronRight } from '@tamagui/lucide-icons';
import { useCartStore } from '@/src/state/useCartStore';
import { useAuthStore } from '@/src/state/useAuthStore';
import { useCheckoutStore } from '@/src/state/useCheckoutStore';
import { useAccountAddresses } from '@/src/features/account/hooks/useAccountAddresses';
import { useShippingMethods } from '@/src/features/checkout/hooks/useShippingMethods';
import { AddressSelector } from '@/src/features/checkout/components/AddressSelector';
import { ShippingMethodSelector } from '@/src/features/checkout/components/ShippingMethodSelector';
import { CheckoutStepIndicator } from '@/src/features/checkout/components/CheckoutStepIndicator';
import { magentoClient, type CreateOrderPayload } from '@/src/api/magentoClient';
import { orderKeys } from '@/src/features/orders/hooks/useOrders';

export default function CheckoutScreen() {
  const router = useRouter();
  const { items, clearCart, coupon } = useCartStore();
  const customer = useAuthStore((state) => state.customer);
  const queryClient = useQueryClient();
  const { data: addresses = [], isLoading: addressesLoading } = useAccountAddresses();
  const {
    step,
    shippingAddress,
    shippingMethod,
    paymentMethod,
    notes,
    setShippingAddress,
    setShippingMethod,
    setPaymentMethod,
    setNotes,
    nextStep,
    previousStep,
    reset,
  } = useCheckoutStore();

  const {
    data: shippingMethods = [],
    isLoading: shippingMethodsLoading,
    refetch: refetchShippingMethods,
  } = useShippingMethods({ address: shippingAddress, items });

  useEffect(() => {
    if (!shippingMethods.length) {
      return;
    }
    const active = shippingMethods.find((method) => shippingMethod?.id === method.id);
    if (!active) {
      setShippingMethod(shippingMethods[0]);
    }
  }, [shippingMethods, shippingMethod, setShippingMethod]);

  // Calculate totals
  const subtotal = useMemo(
    () =>
      items.reduce((sum, line) => sum + (line.product.price ?? 0) * line.quantity, 0),
    [items],
  );
  const currency = items[0]?.product.currency ?? 'CAD';
  const shippingCost = shippingMethod?.price ?? 0;
  const total = subtotal + shippingCost;

  // Handle checkout
  const checkoutMutation = useMutation({
    mutationFn: (payload: CreateOrderPayload) => magentoClient.createOrder(payload),
    onSuccess: (order) => {
      clearCart();
      reset();
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      Alert.alert('Order placed', `Order ${order.id} is ready. Check Notifications for live tracking.`, [
        {
          text: 'Open notifications',
          onPress: () => {
            router.push('/(tabs)/notification' as never);
            router.back();
          },
        },
        {
          text: 'Close',
          onPress: () => router.back(),
        },
      ]);
    },
    onError: (error) => {
      Alert.alert('Checkout failed', error instanceof Error ? error.message : 'Please try again later.');
    },
  });

  const handlePlaceOrder = () => {
    if (!shippingAddress || !shippingMethod) {
      Alert.alert('Missing information', 'Please complete all checkout steps.');
      return;
    }

    const shippingPayload = shippingAddress
      ? {
          addressId: shippingAddress.id,
          address: shippingAddress,
        }
      : undefined;
    const payload: CreateOrderPayload = {
      items: items.map((line) => ({
        productId: line.product.id,
        sku: line.product.sku,
        name: line.product.name,
        quantity: line.quantity,
        price: line.product.price ?? 0,
        currency: line.product.currency ?? currency,
        image: line.product.image,
      })),
      customer: customer
        ? {
            id: customer.id,
            email: customer.email,
            name: `${customer.firstname ?? ''} ${customer.lastname ?? ''}`.trim() || customer.email,
          }
        : undefined,
      shipping: shippingPayload,
      billing: shippingPayload,
      shippingMethod: shippingMethod
        ? {
            carrierCode: shippingMethod.carrierCode,
            methodCode: shippingMethod.methodCode,
            label: shippingMethod.label,
          }
        : undefined,
      paymentMethod: { method: paymentMethod },
      couponCode: coupon?.code,
      notes: notes?.trim() ? notes.trim() : undefined,
    };
    checkoutMutation.mutate(payload);
  };

  const handleNext = () => {
    if (step === 'shipping' && !shippingAddress) {
      Alert.alert('Select address', 'Please select a shipping address to continue.');
      return;
    }
    if (step === 'method') {
      if (!shippingAddress) {
        Alert.alert('Select address', 'Please choose a shipping address before selecting a method.');
        return;
      }
      if (!shippingMethod) {
        Alert.alert('Select shipping', 'Please select a shipping method to continue.');
        return;
      }
    }
    nextStep();
  };

  // Render step content
  const renderStepContent = () => {
    switch (step) {
      case 'shipping':
        return (
          <YStack gap="$3">
            <Paragraph size="$5" fontWeight="600">
              Select Shipping Address
            </Paragraph>
            <AddressSelector
              addresses={addresses}
              selectedId={shippingAddress?.id}
              onSelect={setShippingAddress}
              loading={addressesLoading}
            />
          </YStack>
        );

      case 'method':
        return (
          <YStack gap="$3">
            <Paragraph size="$5" fontWeight="600">
              Select Shipping Method
            </Paragraph>
            {!shippingAddress ? (
              <Card borderRadius={16} padding="$4" backgroundColor="#fff7ed">
                <Paragraph color="#ea580c">
                  Please choose a shipping address first.
                </Paragraph>
              </Card>
            ) : (
              <ShippingMethodSelector
                methods={shippingMethods}
                selectedId={shippingMethod?.id}
                onSelect={setShippingMethod}
                loading={shippingMethodsLoading}
                onRetry={() => refetchShippingMethods()}
              />
            )}
          </YStack>
        );

      case 'payment':
        return (
          <YStack gap="$3">
            <Paragraph size="$5" fontWeight="600">
              Payment Method
            </Paragraph>
            <Card
              borderRadius={16}
              padding="$4"
              borderColor={paymentMethod === 'checkmo' ? '#0ea5e9' : '#e2e8f0'}
              backgroundColor={paymentMethod === 'checkmo' ? '#f0f9ff' : '#fff'}
              borderWidth={2}
              pressStyle={{ opacity: 0.8 }}
              onPress={() => setPaymentMethod('checkmo')}
            >
              <XStack justifyContent="space-between" alignItems="center">
                <YStack>
                  <Text style={styles.paymentLabel}>Check / Money Order</Text>
                  <Paragraph color="#64748b" size="$3">
                    Payment accepted upon delivery
                  </Paragraph>
                </YStack>
                <View
                  style={[
                    styles.radio,
                    paymentMethod === 'checkmo' && styles.radioSelected,
                  ]}
                >
                  {paymentMethod === 'checkmo' && <View style={styles.radioDot} />}
                </View>
              </XStack>
            </Card>

            <YStack gap="$2">
              <Paragraph size="$3" fontWeight="600">
                Order Notes (Optional)
              </Paragraph>
              <TextInput
                style={styles.notesInput}
                placeholder="Add any special instructions..."
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={4}
                placeholderTextColor="#cbd5e1"
              />
            </YStack>
          </YStack>
        );

      case 'review':
        return (
          <ScrollView scrollEnabled={false}>
            <YStack gap="$4">
              <YStack gap="$3">
                <Paragraph size="$5" fontWeight="600">
                  Shipping Address
                </Paragraph>
                {shippingAddress && (
                  <Card borderRadius={16} padding="$3" backgroundColor="#f8fafc">
                    <Text style={styles.reviewLabel}>
                      {shippingAddress.firstname} {shippingAddress.lastname}
                    </Text>
                    <Paragraph size="$3" color="#64748b">
                      {shippingAddress.street?.[0]}
                    </Paragraph>
                    <Paragraph size="$3" color="#64748b">
                      {shippingAddress.city}, {shippingAddress.region}{' '}
                      {shippingAddress.postcode}
                    </Paragraph>
                  </Card>
                )}
              </YStack>

              <YStack gap="$3">
                <Paragraph size="$5" fontWeight="600">
                  Shipping Method
                </Paragraph>
                {shippingMethod && (
                  <Card borderRadius={16} padding="$3" backgroundColor="#f8fafc">
                    <XStack justifyContent="space-between">
                      <Text style={styles.reviewLabel}>{shippingMethod.label}</Text>
                      <Text style={styles.reviewValue}>
                        ${shippingMethod.price.toFixed(2)}
                      </Text>
                    </XStack>
                  </Card>
                )}
              </YStack>

              <YStack gap="$3">
                <Paragraph size="$5" fontWeight="600">
                  Order Items ({items.length})
                </Paragraph>
                <YStack gap="$2">
                  {items.map((line) => (
                    <Card
                      key={line.product.id}
                      borderRadius={12}
                      padding="$2"
                      backgroundColor="#f8fafc"
                    >
                      <XStack justifyContent="space-between">
                        <YStack flex={1}>
                          <Text style={styles.reviewItemName}>
                            {line.product.name}
                          </Text>
                          <Paragraph size="$2" color="#64748b">
                            {currency} {line.product.price?.toFixed(2)} x{' '}
                            {line.quantity}
                          </Paragraph>
                        </YStack>
                        <Text style={styles.reviewItemPrice}>
                          {currency}{' '}
                          {((line.product.price ?? 0) * line.quantity).toFixed(2)}
                        </Text>
                      </XStack>
                    </Card>
                  ))}
                </YStack>
              </YStack>

              {notes && (
                <YStack gap="$3">
                  <Paragraph size="$5" fontWeight="600">
                    Order Notes
                  </Paragraph>
                  <Card borderRadius={16} padding="$3" backgroundColor="#f8fafc">
                    <Paragraph size="$3">{notes}</Paragraph>
                  </Card>
                </YStack>
              )}

              <Card borderRadius={16} padding="$4" backgroundColor="#f0f9ff">
                <YStack gap="$3">
                  <XStack justifyContent="space-between">
                    <Paragraph color="#64748b">Subtotal</Paragraph>
                    <Text style={styles.totalValue}>
                      {currency} {subtotal.toFixed(2)}
                    </Text>
                  </XStack>
                  <XStack justifyContent="space-between">
                    <Paragraph color="#64748b">Shipping</Paragraph>
                    <Text style={styles.totalValue}>
                      {currency} {shippingCost.toFixed(2)}
                    </Text>
                  </XStack>
                  <XStack
                    justifyContent="space-between"
                    borderTopWidth={1}
                    borderTopColor="#0ea5e9"
                    paddingTop="$3"
                  >
                    <Paragraph fontWeight="700">Total</Paragraph>
                    <Text style={styles.totalValue}>
                      {currency} {total.toFixed(2)}
                    </Text>
                  </XStack>
                </YStack>
              </Card>
            </YStack>
          </ScrollView>
        );

      default:
        return null;
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.container}>
        {/* Header */}
        <XStack alignItems="center" gap="$3" marginBottom="$4">
          <Pressable onPress={() => router.back()}>
            <ArrowLeft size={24} color="#0f172a" />
          </Pressable>
          <Text style={styles.title}>Checkout</Text>
        </XStack>

        {/* Step Indicator */}
        <CheckoutStepIndicator currentStep={step} />

        {/* Step Content */}
        <View style={styles.content}>{renderStepContent()}</View>

        {/* Summary Card */}
        <Card borderRadius={16} padding="$3" backgroundColor="#f8fafc" marginBottom="$4">
          <XStack justifyContent="space-between" alignItems="center">
            <YStack>
              <Paragraph color="#64748b" size="$2">
                Total
              </Paragraph>
              <Text style={styles.totalLabel}>
                {currency} {total.toFixed(2)}
              </Text>
            </YStack>
            <Paragraph size="$2" color="#64748b">
              {items.length} item{items.length !== 1 ? 's' : ''}
            </Paragraph>
          </XStack>
        </Card>

        {/* Navigation Buttons */}
        <XStack gap="$3" paddingBottom="$4">
          {step !== 'shipping' && (
            <Button
              flex={1}
              size="$4"
              variant="outlined"
              onPress={previousStep}
            >
              Back
            </Button>
          )}
          {step !== 'review' ? (
            <Button
              flex={1}
              size="$4"
              onPress={handleNext}
            >
              Continue
            </Button>
          ) : (
            <Button
              flex={1}
              size="$4"
              onPress={handlePlaceOrder}
              disabled={checkoutMutation.isPending}
            >
              {checkoutMutation.isPending ? 'Placing order...' : 'Place Order'}
            </Button>
          )}
        </XStack>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  content: {
    gap: 16,
    marginBottom: 24,
  },
  paymentLabel: {
    fontSize: 16,
    fontWeight: '600',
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
  notesInput: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: '#0f172a',
    fontFamily: 'System',
    textAlignVertical: 'top',
  },
  reviewLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  reviewValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  reviewItemName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
  },
  reviewItemPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0ea5e9',
  },
  totalValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
});
