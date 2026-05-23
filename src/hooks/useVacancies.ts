import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type {
  AdminDeleteResult,
  AdminPagedCandidates,
  AdminPagedVacancies,
  AdminVacancyCreate,
  AdminVacancyDetail,
  AdminVacancyOut,
  AdminVacancyUpdate,
  VacancyStatus,
} from '../types/api';

const sanitize = <T extends object>(input: T): T => {
  const out: Record<string, unknown> = {};
  Object.entries(input).forEach(([key, value]) => {
    if (value !== '' && value !== undefined && value !== null) out[key] = value;
  });
  return out as T;
};

export interface VacanciesListParams {
  company_id?: string;
  is_available?: boolean;
  status?: VacancyStatus | '';
  search?: string;
  offset?: number;
  limit?: number;
}

export const useVacancies = (params: VacanciesListParams = {}) =>
  useQuery({
    queryKey: ['admin', 'vacancies', params],
    queryFn: async () => {
      const { data } = await api.get<AdminPagedVacancies>('/admin/vacancies', {
        params: sanitize(params),
      });
      return data;
    },
    placeholderData: (prev) => prev,
  });

export const useVacancy = (id: string | undefined) =>
  useQuery({
    queryKey: ['admin', 'vacancies', 'detail', id],
    queryFn: async () => {
      const { data } = await api.get<AdminVacancyDetail>(`/admin/vacancies/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });

export const useVacancyCandidates = (
  id: string | undefined,
  params: { status?: string; offset?: number; limit?: number } = {},
) =>
  useQuery({
    queryKey: ['admin', 'vacancies', 'candidates', id, params],
    queryFn: async () => {
      const { data } = await api.get<AdminPagedCandidates>(`/admin/vacancies/${id}/candidates`, {
        params: sanitize(params),
      });
      return data;
    },
    enabled: Boolean(id),
  });

export const useCreateVacancy = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AdminVacancyCreate) => {
      const { data } = await api.post<AdminVacancyOut>('/admin/vacancies', payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'vacancies'] }),
  });
};

export const useUpdateVacancy = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: AdminVacancyUpdate }) => {
      const res = await api.patch<AdminVacancyOut>(`/admin/vacancies/${id}`, data);
      return res.data;
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['admin', 'vacancies'] });
      qc.invalidateQueries({ queryKey: ['admin', 'vacancies', 'detail', variables.id] });
    },
  });
};

export const useDeleteVacancy = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, force }: { id: string; force?: boolean }) => {
      const { data } = await api.delete<AdminDeleteResult>(`/admin/vacancies/${id}`, {
        params: force ? { force: true } : undefined,
      });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'vacancies'] }),
  });
};
