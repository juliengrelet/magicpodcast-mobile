export interface User {
  id: number;
  email: string;
  firstname?: string;
  lastname?: string;
  avatar?: string | null;
  created_at: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    accessToken: string;
    refreshToken: string;
    user: User;
  };
}

export interface RefreshTokenResponse {
  token: string;
  refreshToken: string;
}

export interface SignupRequest {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  avatar?: {
    uri: string;
    type: string;
    name: string;
  };
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UpdateUserRequest {
  firstName?: string;
  lastName?: string;
  email?: string;
}

export interface Channel {
  id: number;
  name: string;
  youtube_url: string;
  theme_id: number;
  created_at: string;
}

export interface CreateChannelRequest {
  name: string;
  youtube_url: string;
  theme_id: number;
}
