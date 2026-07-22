import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/apiClient'

const EMPTY = []

/** Org user accounts (OWNER only — the API 403s everyone else). */
export function useUsers() {
  const q = useQuery({
    queryKey: ['users'],
    queryFn: () => api.get('/users'),
    retry: false,
  })
  return { users: q.data?.data ?? EMPTY, isLoading: q.isLoading, isError: q.isError, error: q.error }
}

/** Create a staff account (emails an invite to set the password). */
export function useCreateStaff() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body) => api.post('/users', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })
}

/** Activate/deactivate or change a user's role/language. */
export function useUpdateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }) => api.patch(`/users/${id}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })
}

/** Invite a family member and link them to a resident. */
export function useInviteFamily() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ residentId, ...body }) => api.post(`/residents/${residentId}/family`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })
}
