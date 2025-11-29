import { Alert, Linking, Platform, SafeAreaView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Paragraph } from 'tamagui';
import { WebView } from 'react-native-webview';
import { ArrowLeft } from '@tamagui/lucide-icons';
import { activeSite } from '@/src/sites/config';

export default function SignupScreen() {
  const router = useRouter();
  const signupUrl = activeSite.signupUrl ?? 'https://www.nucleartattooca.com/customer/account/create/';

  if (Platform.OS === 'web') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Button size="$3" icon={ArrowLeft} variant="outlined" onPress={() => router.back()}>
            Close
          </Button>
          <Paragraph fontWeight="700">Create account</Paragraph>
          <View style={{ width: 90 }} />
        </View>
        <View style={styles.webFallback}>
          <Paragraph textAlign="center" marginBottom="$3">
            Tap below to open the registration page in a new tab.
          </Paragraph>
          <Button
            onPress={async () => {
              try {
                await Linking.openURL(signupUrl);
              } catch {
                if (typeof window !== 'undefined' && window?.open) {
                  window.open(signupUrl, '_blank');
                }
              }
            }}
          >
            Open registration page
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Button
          size="$3"
          icon={ArrowLeft}
          variant="outlined"
          onPress={() => router.back()}
        >
          Close
        </Button>
        <Paragraph fontWeight="700">Create account</Paragraph>
        <View style={{ width: 90 }} />
      </View>
      <WebView
        source={{ uri: signupUrl }}
        startInLoadingState
        onNavigationStateChange={(event) => {
          const destination = (event.url ?? '').toLowerCase();
          if (
            destination.includes('/customer/account/') &&
            !destination.includes('create') &&
            !destination.includes('login')
          ) {
            Alert.alert('Account created', 'You can now sign in with your new credentials.', [
              { text: 'Go to account', onPress: () => router.back() },
            ]);
          }
        }}
        style={{ flex: 1 }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  webFallback: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    gap: 16,
  },
});
