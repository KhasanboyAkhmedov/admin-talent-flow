import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type {
  AdminDeleteResult,
  AdminPagedAnswers,
  AdminPagedTestSessions,
  AdminTestSessionOut,
  SessionEventOut,
} from '../types/api';

const sanitize = <T extends object>(input: T): T => {
  const out: Record<string, unknown> = {};
  Object.entries(input).forEach(([key, value]) => {
    if (value !== '' && value !== undefined && value !== null) out[key] = value;
  });
  return out as T;
};

export interface TestSessionsParams {
  is_finished?: boolean;
  user_id?: string;
  practice_id?: string;
  min_score?: number;
  started_after?: string;
  offset?: number;
  limit?: number;
}

export const useTestSessions = (params: TestSessionsParams = {}) =>
  useQuery({
    queryKey: ['admin', 'test-sessions', params],
    queryFn: async () => {
      const { data } = await api.get<AdminPagedTestSessions>('/admin/test-sessions', {
        params: sanitize(params),
      });
      return data;
    },
    placeholderData: (prev) => prev,
  });

export const useTestSession = (id: string | undefined) =>
  useQuery({
    queryKey: ['admin', 'test-sessions', 'detail', id],
    queryFn: async () => {
      const { data } = await api.get<AdminTestSessionOut>(`/admin/test-sessions/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });

export const useSessionAnswers = (id: string | undefined) =>
  useQuery({
    queryKey: ['admin', 'test-sessions', 'answers', id],
    queryFn: async () => {
      const { data } = await api.get<AdminPagedAnswers>(`/admin/test-sessions/${id}/answers`);
      return data;
    },
    enabled: Boolean(id),
  });

export const useSessionEvents = (id: string | undefined) =>
  useQuery({
    queryKey: ['admin', 'test-sessions', 'events', id],
    queryFn: async () => {
      const { data } = await api.get<SessionEventOut[]>(`/admin/test-sessions/${id}/events`);
      return data;
    },
    enabled: Boolean(id),
  });

export const useDeleteTestSession = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<AdminDeleteResult>(`/admin/test-sessions/${id}`);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'test-sessions'] }),
  });
};
