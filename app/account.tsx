import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, Paragraph, XStack, YStack } from 'tamagui';
import { useAuthStore } from '@/src/state/useAuthStore';
import { useAccountAddresses } from '@/src/features/account/hooks/useAccountAddresses';
import { useAccountOrders } from '@/src/features/account/hooks/useAccountOrders';
import { magentoClient, type AccountAddress, type AccountOrderDetail } from '@/src/api/magentoClient';
import { useOrders } from '@/src/features/orders/hooks/useOrders';

export default function AccountScreen() {
  const router = useRouter();
  const { customer, status, error, login, logout, refreshProfile } = useAuthStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const isLoading = status === 'loading';
  const addressesQuery = useAccountAddresses();
  const ordersQuery = useAccountOrders();
  const demoOrdersQuery = useOrders({ enabled: Boolean(customer) });
  const [editingAddress, setEditingAddress] = useState<AccountAddress | null>(null);
  const [addressForm, setAddressForm] = useState({
    firstname: '',
    lastname: '',
    street1: '',
    street2: '',
    city: '',
    region: '',
    postcode: '',
    telephone: '',
  });
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [orderDetail, setOrderDetail] = useState<AccountOrderDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const startEditAddress = (address: AccountAddress) => {
    setEditingAddress(address);
    setAddressForm({
      firstname: address.firstname ?? '',
      lastname: address.lastname ?? '',
      street1: address.street?.[0] ?? '',
      street2: address.street?.[1] ?? '',
      city: address.city ?? '',
      region: typeof address.region === 'string' ? address.region : address.region?.region ?? '',
      postcode: address.postcode ?? '',
      telephone: address.telephone ?? '',
    });
  };

  const saveAddress = async () => {
    if (!editingAddress?.id) return;
    setIsSavingAddress(true);
    try {
      const payload: AccountAddress = {
        ...editingAddress,
        firstname: addressForm.firstname,
        lastname: addressForm.lastname,
        street: [addressForm.street1, addressForm.street2].filter(Boolean),
        city: addressForm.city,
        region: typeof editingAddress.region === 'object'
          ? { ...editingAddress.region, region: addressForm.region }
          : addressForm.region,
        postcode: addressForm.postcode,
        telephone: addressForm.telephone,
      };
      await magentoClient.updateAccountAddress(editingAddress.id, payload);
      await addressesQuery.refetch();
      setEditingAddress(null);
      Alert.alert('Address updated');
    } catch (err) {
      Alert.alert('Address update failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setIsSavingAddress(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) {
      Alert.alert('Please fill in your current and new password.');
      return;
    }
    setPasswordLoading(true);
    try {
      await magentoClient.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      Alert.alert('Password updated');
    } catch (err) {
      Alert.alert('Password update failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setPasswordLoading(false);
    }
  };

  const loadOrderDetail = async (orderId: string) => {
    setDetailLoading(true);
    try {
      const detail = await magentoClient.getAccountOrderDetail(orderId);
      setOrderDetail(detail);
    } catch (err) {
      Alert.alert('Failed to load order detail', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleLogin = async () => {
    try {
      await login(username.trim(), password);
      setPassword('');
    } catch (err) {
      Alert.alert('Sign-in failed', err instanceof Error ? err.message : 'Check your email or password.');
    }
  };

  if (customer) {
    const addresses = addressesQuery.data ?? [];
    const orders = ordersQuery.data ?? [];
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <YStack gap="$4">
          <Text style={styles.title}>Welcome back</Text>
          <Card padding="$4" borderRadius={24} bordered>
            <Paragraph fontWeight="700">Account</Paragraph>
            <Paragraph color="#475569" marginTop="$2">{customer.firstname} {customer.lastname}</Paragraph>
            <Paragraph color="#475569">{customer.email}</Paragraph>
            <XStack gap="$2" marginTop="$4">
              <Button flex={1} onPress={() => refreshProfile()} disabled={isLoading}>
                Refresh profile
              </Button>
              <Button flex={1} variant="outlined" onPress={() => logout()}>
                Sign out
              </Button>
            </XStack>
          </Card>
          <Card padding="$4" borderRadius={24} bordered>
            <Paragraph fontWeight="700">Address book</Paragraph>
            {addresses.length ? (
              <YStack gap="$3" marginTop="$3">
                {addresses.map((address) => (
                  <YStack key={address.id ?? `${address.firstname}-${address.postcode}`} gap="$1">
                    <XStack justifyContent="space-between" alignItems="center">
                      <Paragraph fontWeight="600">
                        {address.firstname} {address.lastname}
                        {address.default_billing ? ' - Billing' : ''}
                        {address.default_shipping ? ' - Shipping' : ''}
                      </Paragraph>
                      <Button size="$2" variant="outlined" onPress={() => startEditAddress(address)}>
                        Edit
                      </Button>
                    </XStack>
                    <Paragraph color="#475569">{(address.street ?? []).join(', ')}</Paragraph>
                    <Paragraph color="#475569">
                      {address.city}, {typeof address.region === 'string' ? address.region : address.region?.region} {address.postcode}
                    </Paragraph>
                    <Paragraph color="#94a3b8">{address.country_id} - {address.telephone}</Paragraph>
                  </YStack>
                ))}
              </YStack>
            ) : (
              <Paragraph color="#94a3b8" marginTop="$2">
                No addresses saved yet.
              </Paragraph>
            )}
            {editingAddress ? (
              <YStack gap="$2" marginTop="$4">
                <Paragraph fontWeight="700">Edit address</Paragraph>
                <View style={styles.formRow}>
                  <TextInput
                    style={styles.input}
                    value={addressForm.firstname}
                    onChangeText={(text) => setAddressForm((prev) => ({ ...prev, firstname: text }))}
                    placeholder="First name"
                  />
                  <TextInput
                    style={styles.input}
                    value={addressForm.lastname}
                    onChangeText={(text) => setAddressForm((prev) => ({ ...prev, lastname: text }))}
                    placeholder="Last name"
                  />
                </View>
                <TextInput
                  style={styles.input}
                  value={addressForm.street1}
                  onChangeText={(text) => setAddressForm((prev) => ({ ...prev, street1: text }))}
                  placeholder="Street line 1"
                />
                <TextInput
                  style={styles.input}
                  value={addressForm.street2}
                  onChangeText={(text) => setAddressForm((prev) => ({ ...prev, street2: text }))}
                  placeholder="Street line 2"
                />
                <TextInput
                  style={styles.input}
                  value={addressForm.city}
                  onChangeText={(text) => setAddressForm((prev) => ({ ...prev, city: text }))}
                  placeholder="City"
                />
                <TextInput
                  style={styles.input}
                  value={addressForm.region}
                  onChangeText={(text) => setAddressForm((prev) => ({ ...prev, region: text }))}
                  placeholder="State / Province"
                />
                <TextInput
                  style={styles.input}
                  value={addressForm.postcode}
                  onChangeText={(text) => setAddressForm((prev) => ({ ...prev, postcode: text }))}
                  placeholder="Postal code"
                />
                <TextInput
                  style={styles.input}
                  value={addressForm.telephone}
                  onChangeText={(text) => setAddressForm((prev) => ({ ...prev, telephone: text }))}
                  placeholder="Phone"
                />
                <XStack gap="$2">
                  <Button flex={1} onPress={saveAddress} disabled={isSavingAddress}>
                    {isSavingAddress ? 'Saving...' : 'Save address'}
                  </Button>
                  <Button flex={1} variant="outlined" onPress={() => setEditingAddress(null)}>
                    Cancel
                  </Button>
                </XStack>
              </YStack>
            ) : null}
          </Card>
          <Card padding="$4" borderRadius={24} bordered>
            <Paragraph fontWeight="700">Recent orders</Paragraph>
            {orders.length ? (
              <YStack gap="$3" marginTop="$3">
                {orders.map((order) => (
                  <XStack key={order.id} alignItems="center" justifyContent="space-between">
                    <YStack>
                      <Paragraph fontWeight="600">#{order.id}</Paragraph>
                      <Paragraph color="#475569">{order.created_at ? new Date(order.created_at).toLocaleDateString() : ''}</Paragraph>
                    </YStack>
                    <XStack gap="$2" alignItems="center">
                      <YStack alignItems="flex-end">
                        <Paragraph fontWeight="700">
                          {order.currency ?? 'CAD'} {order.total?.toFixed(2) ?? '--'}
                        </Paragraph>
                        <Paragraph color="#38bdf8">{order.status}</Paragraph>
                      </YStack>
                      <Button size="$2" variant="outlined" onPress={() => loadOrderDetail(order.id)}>
                        View
                      </Button>
                    </XStack>
                  </XStack>
                ))}
              </YStack>
            ) : (
              <Paragraph color="#94a3b8" marginTop="$2">
                No orders yet.
              </Paragraph>
            )}
            {orderDetail ? (
              <Card padding="$3" backgroundColor="#0f172a" borderRadius={16} marginTop="$4">
                <Paragraph color="#f8fafc" fontWeight="700">Order #{orderDetail.id}</Paragraph>
                <Paragraph color="#e2e8f0" marginTop="$1">Status: {orderDetail.status}</Paragraph>
                <Paragraph color="#e2e8f0">Total: {orderDetail.currency ?? 'CAD'} {orderDetail.total?.toFixed(2) ?? '--'}</Paragraph>
                <Paragraph color="#cbd5f5" marginTop="$2">Items:</Paragraph>
                {(orderDetail.items ?? []).map((item, index) => (
                  <Paragraph key={`${item.sku}-${index}`} color="#cbd5f5">
                    {item.name} x {item.qty_ordered}
                  </Paragraph>
                ))}
                <Button marginTop="$3" size="$2" variant="outlined" onPress={() => setOrderDetail(null)}>
                  Close
                </Button>
              </Card>
            ) : detailLoading ? (
              <Paragraph color="#94a3b8" marginTop="$3">Loading order detail...</Paragraph>
            ) : null}
          </Card>
          <Card padding="$4" borderRadius={24} bordered>
            <Paragraph fontWeight="700">Demo orders</Paragraph>
            {demoOrdersQuery.isLoading ? (
              <Paragraph color="#94a3b8" marginTop="$2">Loading demo orders...</Paragraph>
            ) : (demoOrdersQuery.data ?? []).length ? (
              <YStack gap="$3" marginTop="$3">
                {(demoOrdersQuery.data ?? []).map((order) => (
                  <XStack key={order.id} justifyContent="space-between" alignItems="center">
                    <YStack>
                      <Paragraph fontWeight="600">#{order.id}</Paragraph>
                      <Paragraph color="#475569">{order.status}</Paragraph>
                    </YStack>
                    <Paragraph fontWeight="700">
                      {order.currency ?? 'CAD'} {order.total?.toFixed(2) ?? '--'}
                    </Paragraph>
                  </XStack>
                ))}
              </YStack>
            ) : (
              <Paragraph color="#94a3b8" marginTop="$2">
                Place a demo order to see sample data.
              </Paragraph>
            )}
          </Card>
          <Card padding="$4" borderRadius={24} bordered>
            <Paragraph fontWeight="700">Update password</Paragraph>
            <TextInput
              style={styles.input}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              placeholder="Current password"
              secureTextEntry
            />
            <TextInput
              style={styles.input}
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="New password"
              secureTextEntry
            />
            <Button marginTop="$3" onPress={handleChangePassword} disabled={passwordLoading}>
              {passwordLoading ? 'Updating...' : 'Save new password'}
            </Button>
          </Card>
        </YStack>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <YStack gap="$4">
        <Text style={styles.title}>Sign in</Text>
        <Card padding="$4" borderRadius={24} bordered>
          <YStack gap="$3">
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="you@example.com"
            />
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="********"
            />
            {error ? <Paragraph color="#ef4444">{error}</Paragraph> : null}
            <XStack gap="$2">
              <Button flex={1} onPress={handleLogin} disabled={isLoading}>
                {isLoading ? 'Signing in...' : 'Sign in'}
              </Button>
              <Button
                flex={1}
                variant="outlined"
                onPress={() => router.push('/signup')}
              >
                Sign up
              </Button>
            </XStack>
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
  formRow: {
    flexDirection: 'row',
    gap: 12,
  },
});
