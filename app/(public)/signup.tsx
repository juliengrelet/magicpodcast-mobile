import { authService } from '@/API/authService';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function SignupScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [isSigningUp, setIsSigningUp] = useState(false);
  const router = useRouter();

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert('Permission requise', 'Vous devez autoriser l\'accès à la galerie pour sélectionner une photo');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const handleSignup = async () => {
    if (!email || !password) {
      Alert.alert('Erreur', 'Email et mot de passe sont requis');
      return;
    }

    setIsSigningUp(true);

    try {
      const signupData: any = { email, password, firstName, lastName };

      if (avatarUri) {
        // Extraire le type de fichier de l'URI
        const fileType = avatarUri.split('.').pop() || 'jpg';
        signupData.avatar = {
          uri: avatarUri,
          type: `image/${fileType}`,
          name: `avatar.${fileType}`,
        };
      }

      // Appeler authService directement avec saveTokens: false
      await authService.signup(signupData, false);

      Alert.alert(
        'Compte créé !',
        'Votre compte a été créé avec succès. Vous pouvez maintenant vous connecter.',
        [
          {
            text: 'OK',
            onPress: () => router.replace('/(public)/login'),
          },
        ]
      );
    } catch (error) {
      console.error('Signup error:', error);
      Alert.alert('Erreur', 'Impossible de créer le compte');
    } finally {
      setIsSigningUp(false);
    }
  };

  const navigateToLogin = () => {
    // router.push('/(public)/login');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Créer un compte</Text>

      <TouchableOpacity
        style={styles.avatarContainer}
        onPress={pickImage}
        disabled={isSigningUp}
      >
        {avatarUri ? (
          <Image source={{ uri: avatarUri }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarPlaceholderText}>+</Text>
            <Text style={styles.avatarLabel}>Ajouter une photo</Text>
          </View>
        )}
      </TouchableOpacity>

      <TextInput
        style={styles.input}
        placeholder="Prénom (optionnel)"
        value={firstName}
        onChangeText={setFirstName}
        editable={!isSigningUp}
      />

      <TextInput
        style={styles.input}
        placeholder="Nom (optionnel)"
        value={lastName}
        onChangeText={setLastName}
        editable={!isSigningUp}
      />

      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        editable={!isSigningUp}
      />

      <TextInput
        style={styles.input}
        placeholder="Mot de passe"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        editable={!isSigningUp}
      />

      <TouchableOpacity
        style={[styles.button, isSigningUp && styles.buttonDisabled]}
        onPress={handleSignup}
        disabled={isSigningUp}
      >
        {isSigningUp ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>S'inscrire</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity onPress={navigateToLogin} disabled={isSigningUp}>
        <Text style={styles.link}>Déjà un compte ? Se connecter</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 40,
    textAlign: 'center',
  },
  avatarContainer: {
    alignSelf: 'center',
    marginBottom: 30,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  avatarPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#007AFF',
    borderStyle: 'dashed',
  },
  avatarPlaceholderText: {
    fontSize: 40,
    color: '#007AFF',
    fontWeight: '300',
  },
  avatarLabel: {
    fontSize: 12,
    color: '#007AFF',
    marginTop: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
    fontSize: 16,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
    marginBottom: 15,
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
  },
  buttonText: {
    color: '#fff',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
  },
  link: {
    color: '#007AFF',
    textAlign: 'center',
    fontSize: 14,
  },
});
