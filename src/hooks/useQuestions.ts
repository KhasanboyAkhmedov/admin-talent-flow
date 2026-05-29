import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type {
  AdminDeleteResult,
  AdminPagedQuestionHistory,
  AdminPagedQuestions,
  AdminQuestionDifficultyResult,
  QuestionCreate,
  QuestionOut,
  QuestionUpdate,
} from '../types/api';

const sanitize = <T extends object>(input: T): T => {
  const out: Record<string, unknown> = {};
  Object.entries(input).forEach(([key, value]) => {
    if (value !== '' && value !== undefined && value !== null) out[key] = value;
  });
  return out as T;
};

export interface QuestionsListParams {
  category?: string;
  difficulty_min?: number;
  difficulty_max?: number;
  search?: string;
  limit?: number;
  offset?: number;
}

export const useQuestions = (params: QuestionsListParams = {}) =>
  useQuery({
    queryKey: ['admin', 'questions', params],
    queryFn: async () => {
      const { data } = await api.get<AdminPagedQuestions>('/admin/questions', {
        params: sanitize(params),
      });
      return data;
    },
    placeholderData: (prev) => prev,
  });

/**
 * Distinct question categories, derived client-side from a large page of
 * questions. The backend filters categories by exact match, so a free-text
 * box rarely matches — a dropdown of real categories is far more reliable.
 */
export const useQuestionCategories = () => {
  const query = useQuestions({ limit: 200 });
  const categories = useMemo(() => {
    const set = new Set<string>();
    (query.data?.items ?? []).forEach((q) => {
      if (q.category && q.category.trim()) set.add(q.category.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [query.data]);
  return { categories, isLoading: query.isLoading };
};

export const useQuestion = (id: string | undefined) =>
  useQuery({
    queryKey: ['admin', 'questions', 'detail', id],
    queryFn: async () => {
      const { data } = await api.get<QuestionOut>(`/admin/questions/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });

export const useQuestionHistory = (
  id: string | undefined,
  params: { offset?: number; limit?: number } = {},
) =>
  useQuery({
    queryKey: ['admin', 'questions', 'history', id, params],
    queryFn: async () => {
      const { data } = await api.get<AdminPagedQuestionHistory>(
        `/admin/questions/${id}/history`,
        { params: sanitize(params) },
      );
      return data;
    },
    enabled: Boolean(id),
  });

export const useCreateQuestion = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: QuestionCreate) => {
      const { data } = await api.post<QuestionOut>('/admin/questions', payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'questions'] }),
  });
};

export const useUpdateQuestion = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: QuestionUpdate }) => {
      const res = await api.patch<QuestionOut>(`/admin/questions/${id}`, data);
      return res.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'questions'] }),
  });
};

export const useUpdateQuestionDifficulty = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      new_difficulty,
      change_reason,
    }: {
      id: string;
      new_difficulty: number;
      change_reason?: string;
    }) => {
      const { data } = await api.patch<AdminQuestionDifficultyResult>(
        `/admin/questions/${id}/difficulty`,
        { new_difficulty, change_reason },
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'questions'] }),
  });
};

export const useDeleteQuestion = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, force }: { id: string; force?: boolean }) => {
      const { data } = await api.delete<AdminDeleteResult>(`/admin/questions/${id}`, {
        params: force ? { force: true } : undefined,
      });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'questions'] }),
  });
};

export const useBulkCreateQuestions = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: QuestionCreate[]) => {
      const { data } = await api.post<QuestionOut[]>('/admin/questions/bulk', payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'questions'] }),
  });
};
