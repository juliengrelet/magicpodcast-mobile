import { apiClient } from './client';

export interface Resource {
  id: number;
  resource_id: string;
  theme: number;
  title: string;
  thumbnail: string;
  description: string;
  created_at: string;
}

export interface YouTubeChannelSearchResult {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  subscriberCount?: string;
}

export interface YouTubeSearchResponse {
  success: boolean;
  count: number;
  channels: YouTubeChannelSearchResult[];
}

export interface CreateResourceData {
  resource_id: string;
  themeId: number;
  title: string;
  thumbnail: string;
  description: string;
}

class ChannelService {
  async findByTheme(themeId: number): Promise<Resource[]> {
    return apiClient.get<Resource[]>(`/api/v1/resources?theme_id=${themeId}`);
  }

  async searchYouTubeChannels(query: string, maxResults: number = 10): Promise<YouTubeChannelSearchResult[]> {
    const encodedQuery = encodeURIComponent(query);
    const response = await apiClient.get<YouTubeSearchResponse>(
      `/api/v1/youtube/channels/search?q=${encodedQuery}&maxResults=${maxResults}`
    );
    return response.channels;
  }

  async create(data: CreateResourceData): Promise<Resource> {
    return apiClient.post<Resource>('/api/v1/resources', data);
  }

  async delete(id: number): Promise<void> {
    const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000'}/api/v1/resources/${id}`, {
      method: 'DELETE',
      headers: await this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
  }

  private async getAuthHeaders(): Promise<HeadersInit> {
    const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
    const token = await AsyncStorage.getItem('authToken');

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
  }
}

export const channelService = new ChannelService();
