import { Link, router } from 'expo-router';
import { StyleSheet, Text, View, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TouchableOpacity } from 'react-native-gesture-handler';

export default function Welcome() {
  const handleLogin = () => {
    router.push('/(auth)/login');
  };

  const handleSignUp = () => {
    router.push('/(auth)/signup');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Welcome to Planzaa</Text>
          <Text style={styles.description}>
            Create and share beautiful invitations for any occasion.
          </Text>
        </View>

        <View style={styles.illustrationContainer}>
          <Image
            source={require('../assets/images/welcome_illu.png')}
            style={styles.illustration}
            resizeMode="contain"
          />
        </View>

        <View style={styles.actions}>
          <TouchableOpacity 
            style={styles.signUpButton}
            onPress={handleSignUp}
            activeOpacity={0.7}
          >
            <Text style={styles.signUpText}>Sign Up</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.logInButton}
            onPress={handleLogin}
            activeOpacity={0.7}
          >
            <Text style={styles.logInText}>Log In</Text>
          </TouchableOpacity>

          <Text style={styles.terms}>
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#18181b',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    paddingVertical: 48,
  },
  header: {
    alignItems: 'center',
    marginTop: 48,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: '#a1a1aa',
    textAlign: 'center',
    maxWidth: '80%',
  },
  illustrationContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 24,
  },
  illustration: {
    width: '100%',
    height: '100%',
    maxHeight: 400,
  },
  actions: {
    gap: 12,
  },
  signUpButton: {
    backgroundColor: '#0284c7',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  signUpText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  logInButton: {
    backgroundColor: '#27272a',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  logInText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  terms: {
    color: '#71717a',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 16,
  },
});
