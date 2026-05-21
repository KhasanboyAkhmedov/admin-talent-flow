import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import type {
  AdminActivityResponse,
  AdminDashboardSummary,
  AdminStudentStatsResponse,
} from '../types/api';

export const useDashboardSummary = () =>
  useQuery({
    queryKey: ['admin', 'dashboard', 'summary'],
    queryFn: async () => {
      const { data } = await api.get<AdminDashboardSummary>('/admin/dashboard/summary');
      return data;
    },
  });

export const useDashboardActivity = (limit = 20) =>
  useQuery({
    queryKey: ['admin', 'dashboard', 'activity', limit],
    queryFn: async () => {
      const { data } = await api.get<AdminActivityResponse>('/admin/dashboard/activity', {
        params: { limit },
      });
      return data;
    },
  });

export interface DashboardStudentsParams {
  group_name?: string;
  search?: string;
  offset?: number;
  limit?: number;
}

export const useDashboardStudents = (params: DashboardStudentsParams) =>
  useQuery({
    queryKey: ['admin', 'dashboard', 'students', params],
    queryFn: async () => {
      const { data } = await api.get<AdminStudentStatsResponse>('/admin/dashboard/students', {
        params,
      });
      return data;
    },
    placeholderData: (prev) => prev,
  });
