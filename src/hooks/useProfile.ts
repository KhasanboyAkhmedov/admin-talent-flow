import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type {
  UserProfileMePasswordUpdate,
  UserProfileMeUpdate,
  UserProfileOut,
} from '../types/api';

const ME_KEY = ['users', 'me'] as const;

export const useMyProfile = (enabled = true) =>
  useQuery({
    queryKey: ME_KEY,
    queryFn: async () => {
      const { data } = await api.get<UserProfileOut>('/users/me');
      return data;
    },
    enabled,
    staleTime: 60_000,
  });

export const useUpdateMyProfile = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UserProfileMeUpdate) => {
      const { data } = await api.patch<UserProfileOut>('/users/me', payload);
      return data;
    },
    onSuccess: (data) => {
      qc.setQueryData(ME_KEY, data);
    },
  });
};

export const useChangeMyPassword = () =>
  useMutation({
    mutationFn: async (payload: UserProfileMePasswordUpdate) => {
      await api.post('/users/me/password', payload);
    },
  });

export const useUploadMyAvatar = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append('file', file);
      const { data } = await api.post<UserProfileOut>('/users/me/avatar', form, {
        // Let axios set the multipart boundary header automatically by leaving
        // Content-Type undefined.
        headers: { 'Content-Type': undefined as unknown as string },
      });
      return data;
    },
    onSuccess: (data) => {
      qc.setQueryData(ME_KEY, data);
    },
  });
};

export const useRemoveMyAvatar = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.delete<UserProfileOut>('/users/me/avatar');
      return data;
    },
    onSuccess: (data) => {
      qc.setQueryData(ME_KEY, data);
    },
  });
};
