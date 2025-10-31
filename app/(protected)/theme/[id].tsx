import { channelService, Resource, YouTubeChannelSearchResult } from '@/API/channelService';
import { themeService } from '@/API/themeService';
import ScheduleModal from '@/components/ScheduleModal';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Audio } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ThemeDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [playingPodcastId, setPlayingPodcastId] = useState<number | null>(null);
  const [isAddChannelModalVisible, setIsAddChannelModalVisible] = useState(false);
  const [isScheduleModalVisible, setIsScheduleModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<YouTubeChannelSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<YouTubeChannelSearchResult | null>(null);
  const [activeTab, setActiveTab] = useState<'channels' | 'podcasts'>('podcasts');

  const { data: theme, isLoading: isLoadingTheme } = useQuery({
    queryKey: ['theme', id],
    queryFn: () => themeService.findOne(Number(id)),
    enabled: !!id,
  });

  const { data: podcasts, isLoading: isLoadingPodcasts } = useQuery({
    queryKey: ['theme', id, 'podcasts'],
    queryFn: () => themeService.getPodcasts(Number(id)),
    enabled: !!id,
  });

  const { data: channelsData, isLoading: isLoadingChannels } = useQuery({
    queryKey: ['theme', id, 'channels'],
    queryFn: async () => {
      const result = await channelService.findByTheme(Number(id));
      console.log(`Channels fetched for theme ${id}:`, result);
      return result;
    },
    enabled: !!id,
  });

  // Filter channels to ensure they belong to the current theme
  const channels = channelsData?.filter((channel: Resource) => channel.theme === Number(id)) || [];

  const createChannelMutation = useMutation({
    mutationFn: (data: { resource_id: string; themeId: number; title: string; thumbnail: string; description: string }) =>
      channelService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['theme', id, 'channels'] });
      setIsAddChannelModalVisible(false);
      setSearchQuery('');
      setSearchResults([]);
      setSelectedChannel(null);
    },
    onError: (error) => {
      Alert.alert('Erreur', 'Une erreur est survenue lors de l\'ajout de la chaîne');
      console.error('Error creating channel:', error);
    },
  });

  const deleteChannelMutation = useMutation({
    mutationFn: (resourceId: number) => channelService.delete(resourceId),
    onSuccess: () => {
      // Invalidate all channels queries to ensure clean state
      queryClient.invalidateQueries({ queryKey: ['theme', id, 'channels'] });
      queryClient.invalidateQueries({ queryKey: ['theme', id, 'podcasts'] });
    },
    onError: (error) => {
      Alert.alert('Erreur', 'Une erreur est survenue lors de la suppression');
      console.error('Error deleting channel:', error);
    },
  });

  const deleteThemeMutation = useMutation({
    mutationFn: (themeId: number) => themeService.delete(themeId),
    onSuccess: () => {
      // Invalidate all related queries
      queryClient.invalidateQueries({ queryKey: ['themes'] });
      queryClient.invalidateQueries({ queryKey: ['theme'] });
      router.back();
    },
    onError: (error) => {
      Alert.alert('Erreur', 'Une erreur est survenue lors de la suppression du thème');
      console.error('Error deleting theme:', error);
    },
  });

  const isLoading = isLoadingTheme || isLoadingPodcasts || isLoadingChannels;

  const handleSearch = async () => {
    console.log(">>> handleSearch ?");
    if (!searchQuery.trim()) {
      Alert.alert('Erreur', 'Veuillez entrer un terme de recherche');
      return;
    }
    console.log(">>> searchQuery ?");
    setIsSearching(true);
    try {
      const results = await channelService.searchYouTubeChannels(searchQuery, 10);
      console.log("results : ", results);
      setSearchResults(results);
    } catch (error) {
      Alert.alert('Erreur', 'Une erreur est survenue lors de la recherche');
      console.error('Error searching channels:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectChannel = (channel: YouTubeChannelSearchResult) => {
    setSelectedChannel(channel);
  };

  const handleAddChannel = () => {
    if (!selectedChannel) {
      Alert.alert('Erreur', 'Veuillez sélectionner une chaîne YouTube');
      return;
    }

    createChannelMutation.mutate({
      resource_id: selectedChannel.id,
      themeId: Number(id),
      title: selectedChannel.title,
      thumbnail: selectedChannel.thumbnailUrl,
      description: selectedChannel.description,
    });
  };

  const handleDeleteChannel = (resourceId: number, channelTitle: string) => {
    Alert.alert(
      'Confirmer la suppression',
      `Voulez-vous vraiment supprimer la chaîne "${channelTitle}" ?`,
      [
        {
          text: 'Annuler',
          style: 'cancel',
        },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => deleteChannelMutation.mutate(resourceId),
        },
      ]
    );
  };

  const handleDeleteTheme = () => {
    Alert.alert(
      'Confirmer la suppression',
      `Voulez-vous vraiment supprimer le thème "${theme?.name}" ? Tous les podcasts et chaînes associés seront également supprimés.`,
      [
        {
          text: 'Annuler',
          style: 'cancel',
        },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => deleteThemeMutation.mutate(Number(id)),
        },
      ]
    );
  };

  const handleCloseModal = () => {
    setIsAddChannelModalVisible(false);
    setSearchQuery('');
    setSearchResults([]);
    setSelectedChannel(null);
  };

  const handlePlayPodcast = async (audioUrl: string, podcastId: number, title: string) => {
    if (!audioUrl) {
      Alert.alert('Erreur', 'Aucun fichier audio disponible pour ce podcast');
      return;
    }

    try {
      // Stop current sound if playing
      if (sound) {
        await sound.stopAsync();
        await sound.unloadAsync();
        setSound(null);
        if (playingPodcastId === podcastId) {
          setPlayingPodcastId(null);
          return;
        }
      }

      // Get auth token
      const token = await AsyncStorage.getItem('authToken');

      // Set audio mode
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
      });

      // Load and play audio with auth headers
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: audioUrl },
        { shouldPlay: true },
        (status) => {
          if (status.isLoaded && status.didJustFinish) {
            setPlayingPodcastId(null);
          }
        },
        true,
        token ? {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        } : undefined
      );

      setSound(newSound);
      setPlayingPodcastId(podcastId);
    } catch (error) {
      Alert.alert('Erreur', 'Une erreur est survenue lors de la lecture du podcast');
      console.error('Error playing podcast:', error);
    }
  };

  const renderPodcastItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.podcastCard}
      activeOpacity={0.7}
      onPress={() => item.audio_url && handlePlayPodcast(item.audio_url, item.id, item.title)}
    >
      <View style={styles.podcastThumbnail}>
        <LinearGradient
          colors={['#667eea', '#764ba2']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.thumbnailGradient}
        >
          {item.audio_url && (
            <View style={[
              styles.playIconContainer,
              playingPodcastId === item.id && styles.playIconContainerActive
            ]}>
              <Text style={styles.playIcon}>
                {playingPodcastId === item.id ? '⏸' : '▶'}
              </Text>
            </View>
          )}
        </LinearGradient>
      </View>
      <View style={styles.podcastInfo}>
        <Text style={styles.podcastTitle} numberOfLines={2}>{item.title}</Text>
        {item.description && (
          <Text style={styles.podcastDescription} numberOfLines={2}>
            {item.description}
          </Text>
        )}
        <View style={styles.podcastMeta}>
          <Text style={styles.podcastDate}>
            {new Date(item.created_at).toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'short'
            })}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#667eea" />
      </SafeAreaView>
    );
  }

  if (!theme) {
    return (
      <SafeAreaView style={styles.errorContainer}>
        <Text style={styles.errorText}>Thème non trouvé</Text>
        <TouchableOpacity style={styles.primaryButton} onPress={() => router.back()}>
          <Text style={styles.primaryButtonText}>Retour</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  console.log("channels : ", channels);

  return (
    <>
      <ScrollView style={styles.content}>
        <LinearGradient
          colors={['#667eea', '#764ba2']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.themeHeader}
        >
          <View style={styles.themeHeaderContent}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.headerButton}>
              <Text style={styles.headerButtonText}>←</Text>
            </TouchableOpacity>
            {/* <Text style={styles.headerTitle} numberOfLines={1}>{theme.name}</Text> */}
            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={() => setIsScheduleModalVisible(true)}
                style={styles.headerButton}
              >
                <Text style={styles.headerButtonText}>📅</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleDeleteTheme}
                style={[styles.headerButton, styles.deleteThemeButton]}
              >
                <Text style={styles.headerButtonText}>🗑️</Text>
              </TouchableOpacity>
            </View>
          </View>

            <Text style={styles.themeName}>{theme.name}</Text>
            {theme.description && (
              <Text style={styles.themeDescription} numberOfLines={3}>{theme.description}</Text>
            )}
            <Text style={styles.themeDate}>
              {new Date(theme.created_at).toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric'
              })}
            </Text>
          </View>
        </LinearGradient>

        {/* Tabs Navigation */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
              style={[styles.tab, activeTab === 'podcasts' && styles.tabActive]}
              onPress={() => setActiveTab('podcasts')}
            >
            <Text style={[styles.tabText, activeTab === 'podcasts' && styles.tabTextActive]}>
              Épisodes
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'channels' && styles.tabActive]}
            onPress={() => setActiveTab('channels')}
          >
            <Text style={[styles.tabText, activeTab === 'channels' && styles.tabTextActive]}>
              Chaînes
            </Text>
          </TouchableOpacity>
        </View>

        {/* Channels Tab */}
        {activeTab === 'channels' && (
          <View style={styles.channelsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Chaînes YouTube</Text>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setIsAddChannelModalVisible(true)}
            >
              <Text style={styles.addButtonText}>+ Ajouter</Text>
            </TouchableOpacity>
          </View>

          {channels && channels.length > 0 ? (
            <View style={styles.channelsList}>
              {channels.map((resource: Resource) => (
                <View key={resource.id} style={styles.channelCard}>
                  {resource.thumbnail ? (
                    <Image
                      source={{ uri: resource.thumbnail }}
                      style={styles.channelThumbnailImage}
                    />
                  ) : (
                    <View style={styles.channelIcon}>
                      <Text style={styles.channelIconText}>▶</Text>
                    </View>
                  )}
                  <View style={styles.channelInfo}>
                    <Text style={styles.channelName} numberOfLines={1}>
                      {resource.title}
                    </Text>
                    {resource.description && (
                      <Text style={styles.channelDescription} numberOfLines={2}>
                        {resource.description}
                      </Text>
                    )}
                  </View>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDeleteChannel(resource.id, resource.title)}
                  >
                    <Text style={styles.deleteButtonText}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>Aucune chaîne YouTube liée</Text>
              <Text style={styles.emptyStateSubtext}>
                Ajoutez des chaînes YouTube pour générer des podcasts
              </Text>
            </View>
          )}
          </View>
        )}

        {/* Podcasts Tab */}
        {activeTab === 'podcasts' && (
        <View style={styles.podcastsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Épisodes</Text>
            <Text style={styles.podcastCount}>{podcasts?.length || 0}</Text>
          </View>

          {podcasts && podcasts.length > 0 ? (
            <View style={styles.podcastsList}>
              {podcasts.map((item: any) => (
                <View key={item.id}>
                  {renderPodcastItem({ item })}
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>Aucun épisode disponible</Text>
            </View>
          )}
        </View>
        )}
      </ScrollView>

      <Modal
        visible={isAddChannelModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCloseModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Rechercher une chaîne YouTube</Text>
              <TouchableOpacity onPress={handleCloseModal} style={styles.closeButton}>
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.searchContainer}>
              <TextInput
                style={styles.searchInput}
                placeholder="Rechercher une chaîne..."
                value={searchQuery}
                onChangeText={(val) => {
                  console.log(">>> val : ", val);
                  setSearchQuery(val);
                }}
                placeholderTextColor="#8f9bb3"
                onSubmitEditing={handleSearch}
              />
              <TouchableOpacity
                style={[styles.searchButton, isSearching && styles.searchButtonDisabled]}
                onPress={handleSearch}
                disabled={isSearching}
              >
                {isSearching ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.searchButtonText}>🔍</Text>
                )}
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.searchResults} showsVerticalScrollIndicator={false}>
              {searchResults.length > 0 ? (
                searchResults.map((channel) => (
                  <TouchableOpacity
                    key={channel.id}
                    style={[
                      styles.searchResultItem,
                      selectedChannel?.id === channel.id && styles.searchResultItemSelected,
                    ]}
                    onPress={() => handleSelectChannel(channel)}
                  >
                    <Image
                      source={{ uri: channel.thumbnailUrl }}
                      style={styles.channelThumbnail}
                    />
                    <View style={styles.searchResultInfo}>
                      <Text style={styles.searchResultTitle} numberOfLines={1}>
                        {channel.title}
                      </Text>
                      <Text style={styles.searchResultDescription} numberOfLines={2}>
                        {channel.description}
                      </Text>
                      {channel.subscriberCount && (
                        <Text style={styles.searchResultSubscribers}>
                          {channel.subscriberCount} abonnés
                        </Text>
                      )}
                    </View>
                    {selectedChannel?.id === channel.id && (
                      <View style={styles.checkmark}>
                        <Text style={styles.checkmarkText}>✓</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                ))
              ) : searchQuery && !isSearching ? (
                <View style={styles.emptySearchState}>
                  <Text style={styles.emptySearchText}>
                    Aucun résultat trouvé
                  </Text>
                </View>
              ) : null}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={[
                  styles.modalButtonAdd,
                  (!selectedChannel || createChannelMutation.isPending) && styles.modalButtonDisabled,
                ]}
                onPress={handleAddChannel}
                disabled={!selectedChannel || createChannelMutation.isPending}
              >
                {createChannelMutation.isPending ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.modalButtonAddText}>
                    Ajouter {selectedChannel ? `"${selectedChannel.title}"` : ''}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Schedule Modal */}
      <ScheduleModal
        visible={isScheduleModalVisible}
        onClose={() => setIsScheduleModalVisible(false)}
        themeId={Number(id)}
        themeName={theme?.name || ''}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "red",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fd',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: '#8f9bb3',
    marginBottom: 20,
    textAlign: 'center',
  },
  primaryButton: {
    backgroundColor: '#667eea',
    paddingHorizontal: 30,
    paddingVertical: 14,
    borderRadius: 12,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(248, 249, 253, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerButtonText: {
    fontSize: 20,
    color: "#ffffff"
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  deleteThemeButton: {
    backgroundColor: 'rgba(248, 249, 253, 0.4)',
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: '#222b45',
    textAlign: 'center',
    marginHorizontal: 12,
  },
  content: {
    flex: 1,
  },
  themeHeader: {
    padding: 24,
    paddingTop: 72,
    paddingBottom: 32,
  },
  themeHeaderContent: {
    gap: 8,
  },
  themeName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  themeDescription: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 22,
    marginBottom: 12,
  },
  themeDate: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
  },
  podcastsSection: {
    padding: 20,
    paddingTop: 24,
    backgroundColor: '#ffffff',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#222b45',
  },
  podcastCount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#8f9bb3',
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  podcastsList: {
    gap: 16,
  },
  podcastCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  podcastThumbnail: {
    width: 80,
    height: 80,
    borderRadius: 12,
    overflow: 'hidden',
    marginRight: 12,
  },
  thumbnailGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIconContainerActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  playIcon: {
    fontSize: 18,
    color: '#fff',
    marginLeft: 2,
  },
  podcastInfo: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  podcastTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#222b45',
    marginBottom: 6,
    lineHeight: 22,
  },
  podcastDescription: {
    fontSize: 13,
    color: '#8f9bb3',
    lineHeight: 18,
    marginBottom: 8,
  },
  podcastMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  podcastDate: {
    fontSize: 12,
    color: '#8f9bb3',
    fontWeight: '500',
  },
  emptyState: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    color: '#8f9bb3',
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#c5cee0',
    marginTop: 8,
    textAlign: 'center',
  },
  channelsSection: {
    padding: 20,
    paddingTop: 24,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
  },
  addButton: {
    backgroundColor: '#667eea',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  channelsList: {
    gap: 12,
  },
  channelCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  channelIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#667eea',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  channelIconText: {
    fontSize: 18,
    color: '#fff',
  },
  channelThumbnailImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 12,
  },
  channelInfo: {
    flex: 1,
  },
  channelName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#222b45',
    marginBottom: 4,
  },
  channelUrl: {
    fontSize: 13,
    color: '#8f9bb3',
  },
  channelDescription: {
    fontSize: 13,
    color: '#8f9bb3',
    lineHeight: 18,
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  deleteButtonText: {
    fontSize: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#222b45',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f8f9fd',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    fontSize: 20,
    color: '#8f9bb3',
  },
  searchContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#f8f9fd',
    borderWidth: 1,
    borderColor: '#edf1f7',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#222b45',
  },
  searchButton: {
    backgroundColor: '#667eea',
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 50,
  },
  searchButtonDisabled: {
    opacity: 0.6,
  },
  searchButtonText: {
    fontSize: 20,
  },
  searchResults: {
    maxHeight: 400,
    marginBottom: 16,
  },
  searchResultItem: {
    flexDirection: 'row',
    padding: 12,
    backgroundColor: '#f8f9fd',
    borderRadius: 12,
    marginBottom: 10,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  searchResultItemSelected: {
    borderColor: '#667eea',
    backgroundColor: '#f0f3ff',
  },
  channelThumbnail: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 12,
  },
  searchResultInfo: {
    flex: 1,
  },
  searchResultTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#222b45',
    marginBottom: 4,
  },
  searchResultDescription: {
    fontSize: 13,
    color: '#8f9bb3',
    lineHeight: 18,
    marginBottom: 4,
  },
  searchResultSubscribers: {
    fontSize: 12,
    color: '#667eea',
    fontWeight: '600',
  },
  checkmark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#667eea',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  checkmarkText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
  },
  emptySearchState: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySearchText: {
    fontSize: 16,
    color: '#8f9bb3',
  },
  modalFooter: {
    paddingTop: 8,
  },
  modalButtonAdd: {
    width: '100%',
    backgroundColor: '#667eea',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalButtonAddText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  modalButtonDisabled: {
    opacity: 0.6,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 12,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#f8f9fd',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: {
    backgroundColor: '#667eea',
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#8f9bb3',
  },
  tabTextActive: {
    color: '#ffffff',
  },
});
