import { ScrollView, Text } from 'react-native';
import { Paragraph } from 'tamagui';

export default function NotificationScreen() {
  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 16, paddingBottom: 140 }}>
      <Text style={{ fontSize: 22, fontWeight: '700' }}>Notifications</Text>
      <Paragraph color="#475569">未来会接入订单、库存与支持提醒。</Paragraph>
    </ScrollView>
  );
}
