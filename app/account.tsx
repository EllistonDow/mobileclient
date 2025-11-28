import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { Button, Card, Paragraph, XStack, YStack } from 'tamagui';
import { useAuthStore } from '@/src/state/useAuthStore';

export default function AccountScreen() {
  const { customer, status, error, login, logout, refreshProfile } = useAuthStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const isLoading = status === 'loading';

  const handleLogin = async () => {
    try {
      await login(username.trim(), password);
      setPassword('');
    } catch (err) {
      Alert.alert('登录失败', err instanceof Error ? err.message : '请检查账号或密码');
    }
  };

  if (customer) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <YStack gap="$4">
          <Text style={styles.title}>欢迎回来</Text>
          <Card padding="$4" borderRadius={24} bordered>
            <Paragraph fontWeight="700">账户信息</Paragraph>
            <Paragraph color="#475569" marginTop="$2">{customer.firstname} {customer.lastname}</Paragraph>
            <Paragraph color="#475569">{customer.email}</Paragraph>
            <XStack gap="$2" marginTop="$4">
              <Button flex={1} onPress={() => refreshProfile()} disabled={isLoading}>
                刷新资料
              </Button>
              <Button flex={1} variant="outlined" onPress={() => logout()}>
                退出登录
              </Button>
            </XStack>
          </Card>
        </YStack>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <YStack gap="$4">
        <Text style={styles.title}>登录账户</Text>
        <Card padding="$4" borderRadius={24} bordered>
          <YStack gap="$3">
            <Text style={styles.label}>邮箱</Text>
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="you@example.com"
            />
            <Text style={styles.label}>密码</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="••••••••"
            />
            {error ? <Paragraph color="#ef4444">{error}</Paragraph> : null}
            <Button onPress={handleLogin} disabled={isLoading}>
              {isLoading ? '登录中…' : '登录'}
            </Button>
          </YStack>
        </Card>
      </YStack>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    gap: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  label: {
    color: '#475569',
    fontSize: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5f5',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#0f172a',
  },
});
