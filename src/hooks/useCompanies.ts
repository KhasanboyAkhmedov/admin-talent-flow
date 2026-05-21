import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type {
  AdminDeleteResult,
  AdminPagedCompanies,
  AdminPagedUsers,
  AdminPagedVacancies,
  CompanyCreate,
  CompanyDetail,
  CompanyOut,
  CompanyUpdate,
} from '../types/api';

const sanitize = <T extends object>(input: T): T => {
  const out: Record<string, unknown> = {};
  Object.entries(input).forEach(([key, value]) => {
    if (value !== '' && value !== undefined && value !== null) out[key] = value;
  });
  return out as T;
};

export interface CompaniesListParams {
  search?: string;
  offset?: number;
  limit?: number;
}

export const useCompanies = (params: CompaniesListParams = {}) =>
  useQuery({
    queryKey: ['admin', 'companies', params],
    queryFn: async () => {
      const { data } = await api.get<AdminPagedCompanies>('/admin/companies', {
        params: sanitize(params),
      });
      return data;
    },
    placeholderData: (prev) => prev,
  });

export const useCompany = (id: string | undefined) =>
  useQuery({
    queryKey: ['admin', 'companies', 'detail', id],
    queryFn: async () => {
      const { data } = await api.get<CompanyDetail>(`/admin/companies/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });

export const useCompanyUsers = (
  id: string | undefined,
  params: { offset?: number; limit?: number } = {},
) =>
  useQuery({
    queryKey: ['admin', 'companies', 'users', id, params],
    queryFn: async () => {
      const { data } = await api.get<AdminPagedUsers>(`/admin/companies/${id}/users`, {
        params: sanitize(params),
      });
      return data;
    },
    enabled: Boolean(id),
  });

export const useCompanyVacancies = (
  id: string | undefined,
  params: { offset?: number; limit?: number } = {},
) =>
  useQuery({
    queryKey: ['admin', 'companies', 'vacancies', id, params],
    queryFn: async () => {
      const { data } = await api.get<AdminPagedVacancies>(`/admin/companies/${id}/vacancies`, {
        params: sanitize(params),
      });
      return data;
    },
    enabled: Boolean(id),
  });

export const useCreateCompany = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CompanyCreate) => {
      const { data } = await api.post<CompanyOut>('/admin/companies', payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'companies'] }),
  });
};

export const useUpdateCompany = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: CompanyUpdate }) => {
      const res = await api.patch<CompanyOut>(`/admin/companies/${id}`, data);
      return res.data;
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['admin', 'companies'] });
      qc.invalidateQueries({ queryKey: ['admin', 'companies', 'detail', variables.id] });
    },
  });
};

export const useDeleteCompany = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, force }: { id: string; force?: boolean }) => {
      const { data } = await api.delete<AdminDeleteResult>(`/admin/companies/${id}`, {
        params: force ? { force: true } : undefined,
      });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'companies'] }),
  });
};
