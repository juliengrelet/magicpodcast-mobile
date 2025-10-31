import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { authService } from '../API/authService';
import { LoginRequest, SignupRequest, User } from '../API/types';
import { userService } from '../API/userService';

export const useAuth = () => {
  const queryClient = useQueryClient();
  const [hasToken, setHasToken] = useState<boolean | null>(null);

  const { data: user, isLoading: isLoadingUser, error } = useQuery<User>({
    queryKey: ['user'],
    queryFn: userService.getMe,
    retry: false,
    enabled: hasToken === true,
  });

  console.log('[useAuth] hasToken:', hasToken, 'user:', user?.email, 'isLoadingUser:', isLoadingUser, 'error:', error?.message);

  useEffect(() => {
    const checkToken = async () => {
      const token = await AsyncStorage.getItem('authToken');
      console.log('[useAuth] Token from storage:', token ? 'exists' : 'null');
      setHasToken(!!token);
    };
    checkToken();
  }, []);

  useEffect(() => {
    if (error) {
      console.log('[useAuth] Error:', error);
      // Ne supprimer le token que si c'est une erreur 401 (unauthorized)
      if (error.message?.includes('401')) {
        console.log('[useAuth] Token invalid, removing...');
        AsyncStorage.removeItem('authToken');
        AsyncStorage.removeItem('refreshToken');
        setHasToken(false);
      }
    }
  }, [error]);

  const signupMutation = useMutation({
    mutationFn: (data: SignupRequest) => authService.signup(data),
    onSuccess: (data) => {
      queryClient.setQueryData(['user'], data.data.user);
      setHasToken(true);
    },
  });

  const loginMutation = useMutation({
    mutationFn: (data: LoginRequest) => authService.login(data),
    onSuccess: (data) => {
      queryClient.setQueryData(['user'], data.data.user);
      setHasToken(true);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: authService.logout,
    onSuccess: async () => {
      queryClient.setQueryData(['user'], null);
      setHasToken(false);
    },
  });

  return {
    user,
    isAuthenticated: !!user,
    isLoading: hasToken === null || (hasToken && isLoadingUser),
    signup: signupMutation.mutateAsync,
    login: loginMutation.mutateAsync,
    logout: logoutMutation.mutateAsync,
    isSigningUp: signupMutation.isPending,
    isLoggingIn: loginMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
  };
};
