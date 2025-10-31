import { CreateThemeData, themeService } from '@/API/themeService';
import { ThemeCard } from '@/components/ThemeCard';
import { useAuth } from '@/hooks/useAuth';
import { useThemes } from '@/hooks/useTheme';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const GRADIENT_COLORS: readonly [string, string, ...string[]][] = [
  ['#667eea', '#764ba2'],
  ['#f093fb', '#f5576c'],
  ['#4facfe', '#00f2fe'],
  ['#43e97b', '#38f9d7'],
  ['#fa709a', '#fee140'],
  ['#30cfd0', '#330867'],
];

export default function HomeScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const { themes, isLoadingThemes } = useThemes();
  const queryClient = useQueryClient();
  const [themeName, setThemeName] = useState('');
  const [themeDescription, setThemeDescription] = useState('');
  const [selectedColor, setSelectedColor] = useState(0);
  const [modalVisible, setModalVisible] = useState(false);

  const handleOpenModal = () => {
    setModalVisible(true);
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setThemeName('');
    setThemeDescription('');
    setSelectedColor(0);
  };

  const createThemeMutation = useMutation({
    mutationFn: (data: CreateThemeData) => themeService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['themes'] });
      handleCloseModal();
    },
    onError: (error) => {
      Alert.alert('Erreur', 'Impossible de créer le thème');
      console.error('Error creating theme:', error);
    },
  });

  const handleCreateTheme = () => {
    if (!themeName.trim()) {
      Alert.alert('Erreur', 'Veuillez entrer un nom de thème');
      return;
    }

    createThemeMutation.mutate({
      name: themeName.trim(),
      description: themeDescription.trim() || undefined,
      color: selectedColor,
    });
  };

  const getGradientForIndex = (index: number) => {
    return GRADIENT_COLORS[index % GRADIENT_COLORS.length];
  };

  const renderThemeCard = ({ item, index }: { item: any; index: number }) => (
    <TouchableOpacity
      style={styles.themeCard}
      onPress={() => router.push(`/(protected)/theme/${item.id}`)}
      activeOpacity={0.9}
    >
      <LinearGradient
        colors={getGradientForIndex(index)}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientCard}
      >
        <View style={styles.cardContent}>
          <Text style={styles.themeTitle}>{item.name}</Text>
          <Text style={styles.themeSubtitle}>
            {new Date(item.created_at).toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'short'
            })}
          </Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Bonjour 👋</Text>
          <Text style={styles.title}>Vos Thèmes</Text>
        </View>
        <TouchableOpacity style={styles.profileButton} onPress={() => router.push('/(protected)/two')}>
          {user?.data?.avatar ? (
            <Image source={{ uri: user?.data.avatar }} style={styles.profileImage} />
          ) : (
            <Text style={styles.profileIcon}>👤</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* {isLoadingThemes ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#667eea" />
        </View>
      ) : (
        // <FlatList
        //   data={themes}
        //   renderItem={({ item, index }: { item: any; index: number }) => {
        //     return <ThemeCard
        //       index={index}
        //       name={item.name}
        //       id={item.id}
        //       created_at={item.created_at}
        //     />
        //   }}
        //   keyExtractor={(item) => item.id.toString()}
        //   contentContainerStyle={styles.listContent}
        //   showsVerticalScrollIndicator={false}
        //   numColumns={2}
        //   columnWrapperStyle={styles.row}
        // />
      )} */}

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={handleOpenModal}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={['#667eea', '#764ba2']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fabGradient}
        >
          <Text style={styles.fabIcon}>+</Text>
        </LinearGradient>
      </TouchableOpacity>

      {/* Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={handleCloseModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={handleCloseModal}
          />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Créer un nouveau thème</Text>
              <TouchableOpacity onPress={handleCloseModal}>
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Nom du thème *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: Intelligence Artificielle"
                  placeholderTextColor="#8f9bb3"
                  value={themeName}
                  onChangeText={setThemeName}
                  autoCapitalize="words"
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Couleur du thème</Text>
                <View style={styles.colorPicker}>
                  {GRADIENT_COLORS.map((colors, index) => (
                    <TouchableOpacity
                      key={index}
                      onPress={() => setSelectedColor(index)}
                      style={[
                        styles.colorOption,
                        selectedColor === index && styles.colorOptionSelected
                      ]}
                    >
                      <LinearGradient
                        colors={colors}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.colorGradient}
                      >
                        {selectedColor === index && (
                          <Text style={styles.colorCheckmark}>✓</Text>
                        )}
                      </LinearGradient>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Description (optionnel)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Décrivez votre thème..."
                  placeholderTextColor="#8f9bb3"
                  value={themeDescription}
                  onChangeText={setThemeDescription}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={handleCloseModal}
                >
                  <Text style={styles.cancelButtonText}>Annuler</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.createButton}
                  onPress={handleCreateTheme}
                  disabled={createThemeMutation.isPending}
                >
                  <LinearGradient
                    colors={['#667eea', '#764ba2']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.createButtonGradient}
                  >
                    {createThemeMutation.isPending ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.createButtonText}>Créer</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: '#fff',
  },
  greeting: {
    fontSize: 14,
    color: '#8f9bb3',
    marginBottom: 4,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#222b45',
  },
  profileButton: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    backgroundColor: '#f8f9fd',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  profileImage: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
  },
  profileIcon: {
    fontSize: 24,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    padding: 16,
  },
  row: {
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  themeCard: {
    width: '48%',
    height: 140,
    marginBottom: 0,
  },
  gradientCard: {
    flex: 1,
    borderRadius: 20,
    padding: 20,
    justifyContent: 'flex-end',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  cardContent: {
    gap: 6,
  },
  themeTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  themeSubtitle: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  fabGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabIcon: {
    fontSize: 32,
    color: '#fff',
    fontWeight: '300',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#222b45',
  },
  closeButton: {
    fontSize: 28,
    color: '#8f9bb3',
    fontWeight: '300',
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#222b45',
    marginBottom: 8,
  },
  colorPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  colorOption: {
    width: 50,
    height: 50,
    borderRadius: 25,
    padding: 3,
    backgroundColor: 'transparent',
  },
  colorOptionSelected: {
    borderWidth: 3,
    borderColor: '#222b45',
  },
  colorGradient: {
    flex: 1,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorCheckmark: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  input: {
    backgroundColor: '#f8f9fd',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#222b45',
    borderWidth: 1,
    borderColor: '#edf1f7',
  },
  textArea: {
    minHeight: 100,
    paddingTop: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#edf1f7',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#8f9bb3',
  },
  createButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  createButtonGradient: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
