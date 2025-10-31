import { apiClient } from './client';
import { AuthResponse } from './types';

export interface ScheduleData {
  theme_id: number;
  day_of_week: number; // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  hour: number; // 0-23
  minute: number; // 0-59
}

export interface Schedule {
  id: number;
  created_at: string;
  cron: string;
  theme: number;
}

export interface ScheduleResponse {
  success: boolean;
  schedule: Schedule | null;
}

const toCronPattern = (dayOfWeek: number, hour: number, minute: number): string => `${minute} ${hour} * * ${dayOfWeek}`;

export const scheduleService = {
  create: async (data: ScheduleData): Promise<any> => {
    const cronPattern = toCronPattern(data.day_of_week, data.hour, data.minute);

    const payload = {
      message: `Generate podcast for theme ${data.theme_id}`,
      theme_id: data.theme_id,
      day_of_week: data.day_of_week,
      hour: data.hour,
      minute: data.minute,
      repeat: {
        pattern: cronPattern,
      },
    };

    const response = await apiClient.post<AuthResponse>('/api/v1/schedules', payload);
    return response;
  },
  findByTheme: async (themeId: number): Promise<Schedule | null> => {
    const response = await apiClient.get<ScheduleResponse>(`/api/v1/schedules/theme/${themeId}`);
    return response.schedule;
  },
  parseCron: (cron: string): { day_of_week: number; hour: number; minute: number } | null => {
    const parts = cron.split(' ');
    if (parts.length !== 5) return null;

    const minute = parseInt(parts[0]);
    const hour = parseInt(parts[1]);
    const day_of_week = parseInt(parts[4]);

    if (isNaN(minute) || isNaN(hour) || isNaN(day_of_week)) return null;

    return { day_of_week, hour, minute };
  },
  update: async (id: number, data: ScheduleData): Promise<any> => {
    const cronPattern = toCronPattern(data.day_of_week, data.hour, data.minute);

    const payload = {
      theme_id: data.theme_id,
      id,
      cron: cronPattern
    };

    const response = await apiClient.patch<AuthResponse>(`/api/v1/schedules/${id}`, payload);
    return response;
  },
  delete: async (id: number): Promise<any> => {
    const response = await apiClient.post<AuthResponse>(`/api/v1/schedules/${id}`, {});
    return response;
  }
};
