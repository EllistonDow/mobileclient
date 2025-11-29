import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { Button, Card, Paragraph, XStack, YStack } from 'tamagui';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ChevronRight } from '@tamagui/lucide-icons';
import { loadStripe } from '@stripe/stripe-js';
import { useCartStore } from '@/src/state/useCartStore';
import { useAuthStore } from '@/src/state/useAuthStore';
import { useCheckoutStore } from '@/src/state/useCheckoutStore';
import { useAccountAddresses } from '@/src/features/account/hooks/useAccountAddresses';
import { useShippingMethods } from '@/src/features/checkout/hooks/useShippingMethods';
import { usePaymentMethods } from '@/src/features/checkout/hooks/usePaymentMethods';
import { AddressSelector } from '@/src/features/checkout/components/AddressSelector';
import { ShippingMethodSelector } from '@/src/features/checkout/components/ShippingMethodSelector';
import { CheckoutStepIndicator } from '@/src/features/checkout/components/CheckoutStepIndicator';
import { magentoClient, type CreateOrderPayload } from '@/src/api/magentoClient';
import { orderKeys } from '@/src/features/orders/hooks/useOrders';
import { StripeCardForm, StripeElementsWrapper, type StripeHelpers } from '@/src/features/checkout/components/StripeCardForm';

const formatRegion = (region?: string | { region?: string; region_code?: string | null }) => {
  if (!region) return '';
  if (typeof region === 'string') return region;
  return region.region ?? region.region_code ?? '';
};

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
    setShippingAddress,
    setShippingMethod,
    setPaymentMethod,
    nextStep,
    previousStep,
    reset,
  } = useCheckoutStore();

  const {
    data: shippingMethods = [],
    isLoading: shippingMethodsLoading,
    refetch: refetchShippingMethods,
  } = useShippingMethods({ address: shippingAddress, items });
  const { data: paymentMethods = [], isLoading: paymentMethodsLoading } = usePaymentMethods({ items });

  const stripePublishableKey = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  const stripePromise = useMemo(() => (stripePublishableKey ? loadStripe(stripePublishableKey) : null), [stripePublishableKey]);
  const [stripeHelpers, setStripeHelpers] = useState<StripeHelpers | null>(null);
  const [stripeError, setStripeError] = useState<string | null>(null);

  useEffect(() => {
    if (shippingAddress || !addresses.length) {
      return;
    }
    const preferred = addresses.find((addr) => addr.default_shipping) ?? addresses[0];
    if (preferred) {
      setShippingAddress(preferred);
    }
  }, [addresses, shippingAddress, setShippingAddress]);

  useEffect(() => {
    if (!shippingMethods.length) {
      return;
    }
    const active = shippingMethods.find((method) => shippingMethod?.id === method.id);
    if (!active) {
      setShippingMethod(shippingMethods[0]);
    }
  }, [shippingMethods, shippingMethod, setShippingMethod]);

  useEffect(() => {
    if (!paymentMethods.length) {
      return;
    }
    if (!paymentMethod || !paymentMethods.find((method) => method.code === paymentMethod)) {
      setPaymentMethod(paymentMethods[0]?.code ?? 'checkmo');
    }
    setStripeError(null);
    setStripeHelpers(null);
  }, [paymentMethods, paymentMethod, setPaymentMethod]);

  // Calculate totals
  const subtotal = useMemo(
    () =>
      items.reduce((sum, line) => sum + (line.product.price ?? 0) * line.quantity, 0),
    [items],
  );
  const currency = items[0]?.product.currency ?? 'CAD';
  const shippingCost = shippingMethod?.price ?? 0;
  const total = subtotal + shippingCost;
  const selectedPayment = paymentMethods.find((method) => method.code === paymentMethod) ?? null;
  const isStripeSelected = Boolean(selectedPayment?.code?.startsWith('stripe'));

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

  const preparePaymentPayload = async (): Promise<CreateOrderPayload['paymentMethod'] | undefined> => {
    if (!selectedPayment) {
      return undefined;
    }
    if (selectedPayment.code.startsWith('stripe')) {
      if (!stripePromise) {
        throw new Error('Stripe configuration missing.');
      }
      if (!stripeHelpers) {
        throw new Error('Please enter your card details.');
      }
      const tokenId = await stripeHelpers.createToken();
      return {
        method: selectedPayment.code,
        additional_data: {
          cc_stripejs_token: tokenId,
        },
      };
    }
    return { method: selectedPayment.code };
  };

  const handlePlaceOrder = async () => {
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
    let paymentPayload: CreateOrderPayload['paymentMethod'] | undefined;
    try {
      paymentPayload = await preparePaymentPayload();
      setStripeError(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to process payment information.';
      setStripeError(message);
      Alert.alert('Payment error', message);
      return;
    }

    const payload: CreateOrderPayload = {
      items: items.map((line) => ({
        productId: line.product.id,
        sku: line.product.sku,
        name: line.product.name,
        quantity: line.quantity,
        price: line.product.price ?? 0,
        currency: line.product.currency ?? currency,
        image: line.product.image,
        parentSku: line.parentSku,
        configurableSelections: line.configurableSelections,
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
      paymentMethod: paymentPayload,
      couponCode: coupon?.code,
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
            <View style={styles.stepHeader}>
              <Paragraph style={styles.stepTitle}>Shipping Address</Paragraph>
              <Paragraph style={styles.stepSubtitle}>
                Choose where we should deliver your order.
              </Paragraph>
            </View>
            <Card style={styles.sectionCard}>
              <AddressSelector
                addresses={addresses}
                selectedId={shippingAddress?.id}
                onSelect={setShippingAddress}
                loading={addressesLoading}
              />
            </Card>
          </YStack>
        );

      case 'method':
        return (
          <YStack gap="$3">
            <View style={styles.stepHeader}>
              <Paragraph style={styles.stepTitle}>Delivery Speed</Paragraph>
              <Paragraph style={styles.stepSubtitle}>
                Live rates from your selected address.
              </Paragraph>
            </View>
            <Card style={styles.sectionCard}>
              {!shippingAddress ? (
                <Paragraph color="#ea580c">Select an address to see shipping methods.</Paragraph>
              ) : (
                <ShippingMethodSelector
                  methods={shippingMethods}
                  selectedId={shippingMethod?.id}
                  onSelect={setShippingMethod}
                  loading={shippingMethodsLoading}
                  onRetry={() => refetchShippingMethods()}
                />
              )}
            </Card>
          </YStack>
        );

      case 'payment':
        return (
          <YStack gap="$3">
            <View style={styles.stepHeader}>
              <Paragraph style={styles.stepTitle}>Payment & Notes</Paragraph>
              <Paragraph style={styles.stepSubtitle}>Select a payment option and provide any instructions.</Paragraph>
            </View>
            <Card style={styles.sectionCard}>
              {paymentMethodsLoading ? (
                <ActivityIndicator color="#0ea5e9" />
              ) : paymentMethods.length ? (
                <YStack gap="$2">
                  {paymentMethods.map((method) => {
                    const active = paymentMethod === method.code;
                    return (
                      <Pressable
                        key={method.code}
                        style={[styles.paymentMethodRow, active && styles.paymentMethodRowActive]}
                        onPress={() => setPaymentMethod(method.code)}
                      >
                        <YStack flex={1}>
                          <Text style={styles.paymentLabel}>{method.title ?? method.code}</Text>
                          {method.description ? (
                            <Paragraph style={styles.paymentDescription}>{method.description}</Paragraph>
                          ) : null}
                        </YStack>
                        <View style={[styles.radio, active && styles.radioSelected]}>
                          {active && <View style={styles.radioDot} />}
                        </View>
                      </Pressable>
                    );
                  })}
                </YStack>
              ) : (
                <Paragraph color="#ea580c">No payment methods available.</Paragraph>
              )}
            </Card>
            {isStripeSelected ? (
              stripePromise ? (
                <Card style={styles.sectionCard}>
                  <Paragraph style={styles.paymentLabel}>Card Details</Paragraph>
                  <StripeElementsWrapper stripePromise={stripePromise}>
                    <StripeCardForm onReady={(helpers) => setStripeHelpers(helpers)} />
                  </StripeElementsWrapper>
                  {stripeError ? <Paragraph style={styles.errorText}>{stripeError}</Paragraph> : null}
                </Card>
              ) : (
                <Card style={styles.sectionCard}>
                  <Paragraph color="#ea580c">Stripe is not configured. Please contact support.</Paragraph>
                </Card>
              )
            ) : null}
          </YStack>
        );

      case 'review':
        return (
          <ScrollView scrollEnabled={false}>
            <YStack gap="$3">
              <View style={styles.stepHeader}>
                <Paragraph style={styles.stepTitle}>Review & Confirm</Paragraph>
                <Paragraph style={styles.stepSubtitle}>Double-check every detail before placing your order.</Paragraph>
              </View>
              {shippingAddress && (
                <Card style={styles.reviewCard}>
                  <Paragraph style={styles.reviewLabel}>Ship to</Paragraph>
                  <Paragraph style={styles.reviewValue}>{shippingAddress.firstname} {shippingAddress.lastname}</Paragraph>
                  <Paragraph style={styles.reviewBody}>{shippingAddress.street?.[0]}</Paragraph>
                  <Paragraph style={styles.reviewBody}>
                    {shippingAddress.city}, {formatRegion(shippingAddress.region)} {shippingAddress.postcode}
                  </Paragraph>
                </Card>
              )}
              {shippingMethod && (
                <Card style={styles.reviewCard}>
                  <Paragraph style={styles.reviewLabel}>Delivery</Paragraph>
                  <XStack justifyContent="space-between" alignItems="center">
                    <Paragraph style={styles.reviewValue}>{shippingMethod.label}</Paragraph>
                    <Text style={styles.reviewValue}>${shippingMethod.price.toFixed(2)}</Text>
                  </XStack>
                </Card>
              )}
              <Card style={styles.reviewCard}>
                <Paragraph style={styles.reviewLabel}>Items</Paragraph>
                <View style={styles.detailDivider} />
                <YStack gap="$2">
              {items.map((line) => (
                <XStack key={line.product.id} justifyContent="space-between" alignItems="center">
                  <YStack flex={1}>
                    <Text style={styles.reviewItemName}>{line.product.name}</Text>
                        <Paragraph size="$2" color="#64748b">
                          {currency} {line.product.price?.toFixed(2)} × {line.quantity}
                        </Paragraph>
                      </YStack>
                      <Text style={styles.reviewItemPrice}>
                        {currency} {((line.product.price ?? 0) * line.quantity).toFixed(2)}
                      </Text>
                    </XStack>
                  ))}
                </YStack>
              </Card>
              <Card style={styles.totalCard}>
                <YStack gap="$2">
                  <XStack justifyContent="space-between">
                    <Paragraph color="#64748b">Subtotal</Paragraph>
                    <Text style={styles.totalValue}>{currency} {subtotal.toFixed(2)}</Text>
                  </XStack>
                  <XStack justifyContent="space-between">
                    <Paragraph color="#64748b">Shipping</Paragraph>
                    <Text style={styles.totalValue}>{currency} {shippingCost.toFixed(2)}</Text>
                  </XStack>
                  <View style={styles.detailDivider} />
                  <XStack justifyContent="space-between" alignItems="center">
                    <Paragraph style={styles.grandTotalLabel}>Estimated Total</Paragraph>
                    <Text style={styles.grandTotalValue}>{currency} {total.toFixed(2)}</Text>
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
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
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
        <YStack gap="$4" marginBottom="$4">
          {renderStepContent()}
        </YStack>

        {/* Summary Card */}
        <Card style={styles.summaryCard}>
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
            <OutlineButton title="Back" onPress={previousStep} />
          )}
          {step !== 'review' ? (
            <GlowButton title="Continue" onPress={handleNext} />
          ) : (
            <GlowButton
              title={checkoutMutation.isPending ? 'Placing order...' : 'Place Order'}
              onPress={handlePlaceOrder}
              disabled={checkoutMutation.isPending}
            />
          )}
        </XStack>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f5f5f7',
  },
  container: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  stepHeader: {
    gap: 4,
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
  },
  stepSubtitle: {
    fontSize: 14,
    color: '#64748b',
  },
  sectionCard: {
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
    shadowColor: '#0f172a',
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  paymentLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
  },
  paymentDescription: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  paymentMethodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: 14,
  },
  paymentMethodRowActive: {
    backgroundColor: '#f0f9ff',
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
  errorText: {
    marginTop: 8,
    color: '#dc2626',
    fontSize: 13,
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
  reviewBody: {
    fontSize: 13,
    color: '#475569',
    marginTop: 2,
  },
  reviewCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#fff',
    padding: 18,
    gap: 6,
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
  detailDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#e2e8f0',
    marginVertical: 8,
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
  totalCard: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#bae6fd',
    backgroundColor: '#eff6ff',
    padding: 18,
  },
  grandTotalLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  grandTotalValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0ea5e9',
  },
  summaryCard: {
    borderRadius: 24,
    padding: 18,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16,
  },
  glowButton: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0ea5e9',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  glowButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  outlineButton: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  outlineButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0f172a',
  },
});

type GlowButtonProps = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
};

const GlowButton = ({ title, onPress, disabled }: GlowButtonProps) => {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const active = hovered || pressed;
  return (
    <Pressable
      style={[
        styles.glowButton,
        {
          backgroundColor: active ? '#0ea5e9' : '#fff',
          borderColor: '#cbd5e1',
          opacity: disabled ? 0.5 : 1,
        },
      ]}
      disabled={disabled}
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
    >
      <Text
        style={[
          styles.glowButtonText,
          { color: active ? '#fff' : '#0f172a' },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
};

const OutlineButton = ({ title, onPress }: { title: string; onPress: () => void }) => {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      style={[styles.outlineButton, { opacity: pressed ? 0.8 : 1 }]}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
    >
      <Text style={styles.outlineButtonText}>{title}</Text>
    </Pressable>
  );
};
