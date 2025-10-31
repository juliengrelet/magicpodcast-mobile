import { apiClient } from './client';
import { UpdateUserRequest, User } from './types';

export const userService = {
  getMe: async (): Promise<User> => {
    return apiClient.get<User>('/api/v1/auth/me');
  },

  updateMe: async (data: UpdateUserRequest): Promise<User> => {
    return apiClient.patch<User>('/api/v1/users/me', data);
  },

  getById: async (id: string): Promise<User> => {
    return apiClient.get<User>(`/api/v1/users/${id}`);
  },
};
