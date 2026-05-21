import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type {
  AdminDeleteResult,
  AdminPagedAssignments,
  AdminPagedPractices,
  AdvancedAssignmentUpdate,
  PracticeAssignmentResult,
  PracticeCreate,
  PracticeDetail,
  PracticeInvitationRequest,
  PracticeInvitationResult,
  PracticeOut,
  PracticeUpdate,
  QuestionOut,
} from '../types/api';

const sanitize = <T extends object>(input: T): T => {
  const out: Record<string, unknown> = {};
  Object.entries(input).forEach(([key, value]) => {
    if (value !== '' && value !== undefined && value !== null) out[key] = value;
  });
  return out as T;
};

export interface PracticesListParams {
  is_valid?: boolean;
  search?: string;
  offset?: number;
  limit?: number;
}

export const usePractices = (params: PracticesListParams = {}) =>
  useQuery({
    queryKey: ['admin', 'practices', params],
    queryFn: async () => {
      const { data } = await api.get<AdminPagedPractices>('/admin/practices', {
        params: sanitize(params),
      });
      return data;
    },
    placeholderData: (prev) => prev,
  });

export const usePractice = (id: string | undefined) =>
  useQuery({
    queryKey: ['admin', 'practices', 'detail', id],
    queryFn: async () => {
      const { data } = await api.get<PracticeDetail>(`/admin/practices/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });

export const usePracticeQuestions = (id: string | undefined) =>
  useQuery({
    queryKey: ['admin', 'practices', 'questions', id],
    queryFn: async () => {
      const { data } = await api.get<QuestionOut[]>(`/admin/practices/${id}/questions`);
      return data;
    },
    enabled: Boolean(id),
  });

export const usePracticeAssignments = (
  id: string | undefined,
  params: { is_completed?: boolean; offset?: number; limit?: number } = {},
) =>
  useQuery({
    queryKey: ['admin', 'practices', 'assignments', id, params],
    queryFn: async () => {
      const { data } = await api.get<AdminPagedAssignments>(
        `/admin/practices/${id}/assignments`,
        { params: sanitize(params) },
      );
      return data;
    },
    enabled: Boolean(id),
  });

export const useCreatePractice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: PracticeCreate) => {
      const { data } = await api.post<PracticeOut>('/admin/practices', payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'practices'] }),
  });
};

export const useUpdatePractice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: PracticeUpdate }) => {
      const res = await api.patch<PracticeOut>(`/admin/practices/${id}`, data);
      return res.data;
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['admin', 'practices'] });
      qc.invalidateQueries({ queryKey: ['admin', 'practices', 'detail', variables.id] });
    },
  });
};

export const useDeletePractice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, force }: { id: string; force?: boolean }) => {
      const { data } = await api.delete<AdminDeleteResult>(`/admin/practices/${id}`, {
        params: force ? { force: true } : undefined,
      });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'practices'] }),
  });
};

export const useUpdateAssignments = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: AdvancedAssignmentUpdate;
    }) => {
      // Spec note: always send arrays, never omit.
      const payload: AdvancedAssignmentUpdate = {
        add_user_ids: data.add_user_ids ?? [],
        add_groups: data.add_groups ?? [],
        remove_user_ids: data.remove_user_ids ?? [],
        remove_groups: data.remove_groups ?? [],
        send_invitation: data.send_invitation,
        invitation_url: data.invitation_url,
      };
      const res = await api.patch<PracticeAssignmentResult>(
        `/admin/practices/${id}/assignments`,
        payload,
      );
      return res.data;
    },
    onSuccess: (_, variables) => {
      qc.invalidateQueries({ queryKey: ['admin', 'practices', 'assignments', variables.id] });
    },
  });
};

export const useSendInvitations = () =>
  useMutation({
    mutationFn: async ({ id, data }: { id: string; data: PracticeInvitationRequest }) => {
      const res = await api.post<PracticeInvitationResult>(
        `/admin/practices/${id}/invitations`,
        data,
      );
      return res.data;
    },
  });
