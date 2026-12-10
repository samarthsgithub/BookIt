'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import type { Organization } from '@/lib/types';

export function useCurrentOrg() {
  return useQuery({
    queryKey: ['me'],
    queryFn: () => api.get<{ organization: Organization }>('/auth/me').then((r) => r.organization),
  });
}

export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSettled: () => {
      queryClient.clear();
      router.replace('/login');
    },
  });
}
