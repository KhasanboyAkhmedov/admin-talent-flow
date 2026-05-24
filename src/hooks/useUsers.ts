import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { api } from '../lib/api';
import type {
  AdminBulkUserCreate,
  AdminBulkUserCreateResponse,
  AdminDeleteResult,
  AdminPagedUsers,
  AdminUserCreate,
  AdminUserCreatedOut,
  AdminUserDetail,
  AdminUserOut,
  AdminUserPasswordReset,
  AdminUserPasswordResetResult,
  AdminUserSearchResponse,
  AdminUserUpdate,
  Role,
} from '../types/api';

export interface UsersListParams {
  role?: Role | '';
  search?: string;
  company_id?: string;
  group_name?: string;
  offset?: number;
  limit?: number;
}

const sanitize = <T extends object>(input: T): T => {
  const out: Record<string, unknown> = {};
  Object.entries(input).forEach(([key, value]) => {
    if (value !== '' && value !== undefined && value !== null) out[key] = value;
  });
  return out as T;
};

export const useUsers = (params: UsersListParams) =>
  useQuery({
    queryKey: ['admin', 'users', params],
    queryFn: async () => {
      const { data } = await api.get<AdminPagedUsers>('/admin/users', { params: sanitize(params) });
      return data;
    },
    placeholderData: (prev) => prev,
  });

export const useUser = (id: string | undefined) =>
  useQuery({
    queryKey: ['admin', 'users', 'detail', id],
    queryFn: async () => {
      const { data } = await api.get<AdminUserDetail>(`/admin/users/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });

export const useCreateUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AdminUserCreate) => {
      const { data } = await api.post<AdminUserCreatedOut>('/admin/users', payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
  });
};

export const useUpdateUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: AdminUserUpdate }) => {
      const res = await api.patch<AdminUserOut>(`/admin/users/${id}`, data);
      return res.data;
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      qc.invalidateQueries({ queryKey: ['admin', 'users', 'detail', variables.id] });
    },
  });
};

export const useDeleteUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, force }: { id: string; force?: boolean }) => {
      const { data } = await api.delete<AdminDeleteResult>(`/admin/users/${id}`, {
        params: force ? { force: true } : undefined,
      });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      qc.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
  });
};

export const useResetUserPassword = () =>
  useMutation({
    mutationFn: async ({ id, data }: { id: string; data: AdminUserPasswordReset }) => {
      const res = await api.post<AdminUserPasswordResetResult>(
        `/admin/users/${id}/password-reset`,
        data,
      );
      return res.data;
    },
  });

export interface UserSearchParams {
  q?: string;
  role?: Role | '';
  group_name?: string;
  offset?: number;
  limit?: number;
}

export const useUserSearch = (params: UserSearchParams, enabled = true) =>
  useQuery({
    queryKey: ['admin', 'users', 'search', params],
    queryFn: async () => {
      const { data } = await api.get<AdminUserSearchResponse>('/admin/users/search', {
        params: sanitize(params),
      });
      return data;
    },
    enabled,
    placeholderData: (prev) => prev,
    staleTime: 15_000,
  });

export type InfiniteUserSearchParams = Omit<UserSearchParams, 'offset' | 'limit'> & {
  pageSize?: number;
};

/**
 * Paginated user search for scroll-loaded pickers. Each page fetches
 * `pageSize` (default 10) users; `fetchNextPage` appends the next batch
 * while keeping previously loaded items in `data.pages`.
 */
export const useInfiniteUserSearch = (
  params: InfiniteUserSearchParams,
  enabled = true,
) => {
  const { pageSize = 10, ...rest } = params;
  return useInfiniteQuery({
    queryKey: ['admin', 'users', 'search', 'infinite', { ...rest, pageSize }],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const { data } = await api.get<AdminUserSearchResponse>('/admin/users/search', {
        params: sanitize({ ...rest, offset: pageParam as number, limit: pageSize }),
      });
      return data;
    },
    getNextPageParam: (last) => {
      const loaded = last.offset + last.items.length;
      return loaded < last.total ? loaded : undefined;
    },
    enabled,
    staleTime: 15_000,
  });
};

export const useBulkCreateUsers = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AdminBulkUserCreate) => {
      const { data } = await api.post<AdminBulkUserCreateResponse>('/admin/users/bulk', payload);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
    },
  });
};
