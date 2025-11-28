import { ScrollView, Text } from 'react-native';
import { Paragraph } from 'tamagui';

export default function AccountScreen() {
  return (
    <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
      <Text style={{ fontSize: 22, fontWeight: '700' }}>账户中心</Text>
      <Paragraph color="#475569">登录与订单信息将在这里接入 Magento 账户。</Paragraph>
    </ScrollView>
  );
}
