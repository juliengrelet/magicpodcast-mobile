import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from './client';
import { AuthResponse, LoginRequest, RefreshTokenResponse, SignupRequest } from './types';

export const authService = {
  signup: async (data: SignupRequest, saveTokens: boolean = true): Promise<AuthResponse> => {
    let response: AuthResponse;

    if (data.avatar) {
      // Créer FormData pour l'upload de l'avatar
      const formData = new FormData();
      formData.append('email', data.email);
      formData.append('password', data.password);
      if (data.firstName) formData.append('firstname', data.firstName);
      if (data.lastName) formData.append('lastname', data.lastName);

      // Ajouter l'avatar
      formData.append('avatar', {
        uri: data.avatar.uri,
        type: data.avatar.type,
        name: data.avatar.name,
      } as any);

      response = await apiClient.post<AuthResponse>('/api/v1/auth/signup', formData, false, true);
    } else {
      // Envoyer en JSON si pas d'avatar
      const jsonData = {
        email: data.email,
        password: data.password,
        firstname: data.firstName,
        lastname: data.lastName,
      };
      response = await apiClient.post<AuthResponse>('/api/v1/auth/signup', jsonData, false);
    }

    if (saveTokens) {
      await AsyncStorage.setItem('authToken', response.data.accessToken);
      await AsyncStorage.setItem('refreshToken', response.data.refreshToken);
    }

    return response;
  },

  login: async (data: LoginRequest): Promise<AuthResponse> => {
    const response = await apiClient.post<AuthResponse>('/api/v1/auth/signin', data, false);
    await AsyncStorage.setItem('authToken', response.data.accessToken);
    await AsyncStorage.setItem('refreshToken', response.data.refreshToken);
    return response;
  },

  logout: async (): Promise<{ message: string }> => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      if (token) {
        await apiClient.post<{ message: string }>('/api/v1/auth/logout', undefined, true);
      }
    } catch (error) {
      console.log('Logout API call failed, cleaning up locally');
    } finally {
      // Toujours supprimer les tokens localement
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('refreshToken');
    }
    return { message: 'Logged out successfully' };
  },

  refresh: async (refreshToken: string): Promise<RefreshTokenResponse> => {
    const response = await apiClient.post<RefreshTokenResponse>('/api/v1/auth/refresh', { refreshToken }, false);
    await AsyncStorage.setItem('authToken', response.token);
    return response;
  },
};
