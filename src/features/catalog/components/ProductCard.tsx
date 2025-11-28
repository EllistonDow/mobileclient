import { memo } from 'react';
import { Card, Image, Paragraph, SizableText, YStack } from 'tamagui';
import type { Product } from '@/src/api/magentoClient';

type Props = {
  product: Product;
  onPress?: (product: Product) => void;
  variant?: 'default' | 'compact';
};

export const ProductCard = memo(({ product, onPress, variant = 'default' }: Props) => {
  const isCompact = variant === 'compact';
  return (
    <Card
      size="$4"
      elevate
      bordered={!isCompact}
      backgroundColor={isCompact ? '#0f172a' : undefined}
      padding={isCompact ? '$3' : '$4'}
      onPress={() => onPress?.(product)}
      pressStyle={{ scale: 0.97 }}
    >
      <Card.Header padding={0} marginBottom="$3">
        {product.image ? (
          <Image
            source={{ uri: product.image }}
            style={{
              width: '100%',
              aspectRatio: 1,
              borderRadius: isCompact ? 18 : 12,
            }}
          />
        ) : (
          <YStack
            width="100%"
            aspectRatio={1}
            borderRadius={isCompact ? 18 : 12}
            alignItems="center"
            justifyContent="center"
            backgroundColor="$gray4"
          >
            <Paragraph color="$gray10">Image coming soon</Paragraph>
          </YStack>
        )}
      </Card.Header>
      <YStack gap="$1">
        <SizableText
          size={isCompact ? '$5' : '$6'}
          fontWeight="600"
          numberOfLines={2}
          color={isCompact ? '#f1f5f9' : undefined}
        >
          {product.name}
        </SizableText>
        <Paragraph color={isCompact ? '#94a3b8' : '$gray10'} numberOfLines={2}>
          {product.short_description
            ? product.short_description.replace(/<[^>]+>/g, '').trim()
            : 'Add short copy in the Magento description field.'}
        </Paragraph>
        <SizableText size="$6" fontWeight="700" color={isCompact ? '#38bdf8' : undefined}>
          {product.currency ?? 'USD'} {product.price?.toFixed(2) ?? '--'}
        </SizableText>
      </YStack>
    </Card>
  );
});

ProductCard.displayName = 'ProductCard';
