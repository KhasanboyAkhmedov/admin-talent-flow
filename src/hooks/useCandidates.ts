import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type {
  AdminCandidateCreate,
  AdminCandidateOut,
  AdminCandidateUpdate,
  AdminDeleteResult,
  AdminPagedCandidates,
} from '../types/api';

const sanitize = <T extends object>(input: T): T => {
  const out: Record<string, unknown> = {};
  Object.entries(input).forEach(([key, value]) => {
    if (value !== '' && value !== undefined && value !== null) out[key] = value;
  });
  return out as T;
};

export interface CandidatesListParams {
  status?: string;
  vacancy_id?: string;
  company_id?: string;
  search?: string;
  offset?: number;
  limit?: number;
}

export const useCandidates = (params: CandidatesListParams = {}) =>
  useQuery({
    queryKey: ['admin', 'candidates', params],
    queryFn: async () => {
      const { data } = await api.get<AdminPagedCandidates>('/admin/candidates', {
        params: sanitize(params),
      });
      return data;
    },
    placeholderData: (prev) => prev,
  });

export const useCandidate = (id: string | undefined) =>
  useQuery({
    queryKey: ['admin', 'candidates', 'detail', id],
    queryFn: async () => {
      const { data } = await api.get<AdminCandidateOut>(`/admin/candidates/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });

export const useCreateCandidate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AdminCandidateCreate) => {
      const { data } = await api.post<AdminCandidateOut>('/admin/candidates', payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'candidates'] }),
  });
};

export const useUpdateCandidate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: AdminCandidateUpdate }) => {
      const res = await api.patch<AdminCandidateOut>(`/admin/candidates/${id}`, data);
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'candidates'] }),
  });
};

export const useUpdateCandidateStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await api.patch<AdminCandidateOut>(`/admin/candidates/${id}/status`, { status });
      return res.data;
    },
    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey: ['admin', 'candidates'] });
      const previous = qc.getQueriesData<AdminPagedCandidates>({ queryKey: ['admin', 'candidates'] });
      previous.forEach(([key, value]) => {
        if (!value) return;
        qc.setQueryData<AdminPagedCandidates>(key, {
          ...value,
          items: value.items.map((c) => (c.id === id ? { ...c, status } : c)),
        });
      });
      return { previous };
    },
    onError: (_err, _vars, context) => {
      context?.previous.forEach(([key, value]) => qc.setQueryData(key, value));
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'candidates'] });
    },
  });
};

export const useDeleteCandidate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.delete<AdminDeleteResult>(`/admin/candidates/${id}`);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'candidates'] }),
  });
};
