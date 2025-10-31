import { apiClient } from './client';
import { AuthResponse } from './types';

export interface CreateThemeData {
  name: string;
  description?: string;
  color?: number;
}

export const themeService = {
  findAll: async (): Promise<any> => {
    try {
      const response = await apiClient.get<AuthResponse>('/api/v1/themes');
      return response;
    } catch (error) {
      console.error('Error fetching themes:', error);
      throw error;
    }
  },

  findOne: async (id: number): Promise<any> => {
    try {
      const response = await apiClient.get<AuthResponse>(`/api/v1/themes/${id}`);
      return response;
    } catch (error) {
      console.error(`Error fetching theme ${id}:`, error);
      throw error;
    }
  },

  getPodcasts: async (id: number): Promise<any> => {
    try {
      const response = await apiClient.get<AuthResponse>(`/api/v1/themes/${id}/podcasts`);
      return response;
    } catch (error) {
      console.error(`Error fetching podcasts for theme ${id}:`, error);
      throw error;
    }
  },

  create: async (data: CreateThemeData): Promise<any> => {
    try {
      const response = await apiClient.post<AuthResponse>('/api/v1/themes', data);
      return response;
    } catch (error) {
      console.error('Error creating theme:', error);
      throw error;
    }
  },

  delete: async (id: number): Promise<void> => {
    try {
      await apiClient.delete(`/api/v1/themes/${id}`);
    } catch (error) {
      console.error(`Error deleting theme ${id}:`, error);
      throw error;
    }
  }
};
