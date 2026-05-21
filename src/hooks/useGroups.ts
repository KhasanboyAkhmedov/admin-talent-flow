import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { AdminGroupStatsResponse } from '../types/api';

export const useGroups = () =>
  useQuery({
    queryKey: ['admin', 'groups'],
    queryFn: async () => {
      const { data } = await api.get<AdminGroupStatsResponse>('/admin/groups');
      return data;
    },
  });
