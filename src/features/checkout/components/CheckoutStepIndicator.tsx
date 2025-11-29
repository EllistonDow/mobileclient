import { StyleSheet, View } from 'react-native';
import { Paragraph, XStack } from 'tamagui';
import type { CheckoutStep } from '@/src/state/useCheckoutStore';

type CheckoutStepIndicatorProps = {
  currentStep: CheckoutStep;
};

const STEPS: { id: CheckoutStep; label: string }[] = [
  { id: 'shipping', label: 'Address' },
  { id: 'method', label: 'Shipping' },
  { id: 'payment', label: 'Payment' },
  { id: 'review', label: 'Review' },
];

export const CheckoutStepIndicator = ({ currentStep }: CheckoutStepIndicatorProps) => {
  const currentIndex = STEPS.findIndex((s) => s.id === currentStep);

  return (
    <View style={styles.container}>
      <XStack gap="$2" alignItems="center" justifyContent="space-between">
        {STEPS.map((step, index) => {
          const isActive = index === currentIndex;
          const isCompleted = index < currentIndex;

          return (
            <View key={step.id} style={styles.stepContainer}>
              <View
                style={[
                  styles.circle,
                  isActive && styles.circleActive,
                  isCompleted && styles.circleCompleted,
                ]}
              >
                <Paragraph
                  fontSize={12}
                  fontWeight="600"
                  color={isActive || isCompleted ? '#fff' : '#64748b'}
                >
                  {index + 1}
                </Paragraph>
              </View>
              <Paragraph
                fontSize={12}
                color={isActive ? '#0f172a' : '#94a3b8'}
                marginTop="$1"
                textAlign="center"
              >
                {step.label}
              </Paragraph>
            </View>
          );
        })}
      </XStack>
      <View style={styles.progressBar}>
        <View
          style={[
            styles.progressFill,
            { width: `${((currentIndex + 1) / STEPS.length) * 100}%` },
          ]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 16,
    marginBottom: 24,
  },
  stepContainer: {
    flex: 1,
    alignItems: 'center',
  },
  circle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleActive: {
    backgroundColor: '#0ea5e9',
  },
  circleCompleted: {
    backgroundColor: '#10b981',
  },
  progressBar: {
    height: 4,
    backgroundColor: '#e2e8f0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#0ea5e9',
  },
});
