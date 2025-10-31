import { StyleSheet, TouchableOpacity } from 'react-native';

import { Text, View } from '@/components/Themed';
import { useAuth } from '@/hooks/useAuth';
import { useOnboarding } from '@/hooks/useOnboarding';
import { useRouter } from 'expo-router';

export default function TabTwoScreen() {
  const { logout } = useAuth();
  const { resetOnboarding } = useOnboarding();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await handleResetOnboarding();
      await logout();
      router.replace('/(public)/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleResetOnboarding = async () => {
    try {
      await resetOnboarding();
      // Logout user and redirect to onboarding
      await logout();
      // The root layout will automatically show onboarding since isOnboardingCompleted is now false
    } catch (error) {
      console.error('Reset onboarding error:', error);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Paramètres</Text>
      <View style={styles.separator} lightColor="#eee" darkColor="rgba(255,255,255,0.1)" />

      <TouchableOpacity style={styles.tutorialButton} onPress={handleResetOnboarding}>
        <Text style={styles.tutorialText}>Revoir le tutoriel</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Se déconnecter</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  separator: {
    marginVertical: 30,
    height: 1,
    width: '80%',
  },
  tutorialButton: {
    backgroundColor: '#667eea',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  tutorialText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600'
  },
  logoutButton: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
  },
  logoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600'
  }
});
