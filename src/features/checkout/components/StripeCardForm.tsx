import { useEffect, type ReactNode } from 'react';
import { View, StyleSheet } from 'react-native';
import { CardElement, Elements, useElements, useStripe } from '@stripe/react-stripe-js';

type StripeHelpers = {
  createToken: () => Promise<string>;
};

type StripeCardFormProps = {
  onReady: (helpers: StripeHelpers | null) => void;
};

export const StripeCardForm = ({ onReady }: StripeCardFormProps) => {
  const stripe = useStripe();
  const elements = useElements();

  useEffect(() => {
    if (!stripe || !elements) {
      onReady(null);
      return;
    }
    const helpers: StripeHelpers = {
      async createToken() {
        const cardElement = elements.getElement(CardElement);
        if (!stripe || !cardElement) {
          throw new Error('Stripe is not ready');
        }
        const result = await stripe.createToken(cardElement);
        if (result.error || !result.token?.id) {
          throw result.error ?? new Error('Unable to create token');
        }
        return result.token.id;
      },
    };
    onReady(helpers);
  }, [stripe, elements]);

  return (
    <View style={styles.cardWrapper}>
      <CardElement
        options={{
          style: {
            base: {
              fontSize: '16px',
              fontFamily: 'Inter, system-ui, sans-serif',
              color: '#0f172a',
              '::placeholder': { color: '#94a3b8' },
            },
            invalid: {
              color: '#ef4444',
            },
          },
        }}
      />
    </View>
  );
};

export const StripeElementsWrapper = ({ children, stripePromise }: { children: ReactNode; stripePromise: any }) => (
  <Elements
    stripe={stripePromise}
    options={{
      appearance: { theme: 'stripe' },
      fonts: [{ cssSrc: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap' }],
    }}
  >
    {children}
  </Elements>
);

const styles = StyleSheet.create({
  cardWrapper: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#fff',
  },
});

export type { StripeHelpers };
