import { MutationCache, QueryCache, QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError, forgetCsrfToken } from './client'
import type {
  ApplicationDetail, ApplicationSummary, CvVersion, InterviewSession, InterviewSessionSummary,
  Question, Roadmap, ScheduleItem, SessionUser, Today, Wallet,
} from './types'

const sessionKey = ['session']

export function createQueryClient() {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        // The cookie expired while the app was open: go back to the sign-in screen.
        if (error instanceof ApiError && error.status === 401 && query.queryKey[0] !== sessionKey[0]) endSession(client)
      },
    }),
    mutationCache: new MutationCache({
      // Pages share data (an interview date shows up in three places), and it is all small, so refresh everything on screen.
      onSuccess: () => client.invalidateQueries({ predicate: (q) => q.queryKey[0] !== sessionKey[0] }),
      onError: (error) => {
        if (error instanceof ApiError && error.status === 401 && client.getQueryData(sessionKey)) endSession(client)
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
    },
  })
  return client
}

function endSession(client: QueryClient) {
  forgetCsrfToken()
  client.setQueryData(sessionKey, null)
  client.removeQueries({ predicate: (q) => q.queryKey[0] !== sessionKey[0] })
}

const rememberKey = 'remember'

/** True when the page was opened from another site or the address bar, false after a reload, the back button or one of our own links. */
const openedFromOutside = () => {
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  return entry?.type === 'navigate' && !document.referrer.startsWith(location.origin)
}

/** The signed-in user, or null. Opening the site asks to sign in again unless the user ticked "remember me". */
export const useSession = () =>
  useQuery({
    queryKey: sessionKey,
    staleTime: Infinity,
    queryFn: async () => {
      try {
        const user = await api.get<SessionUser>('/api/auth/me')
        if (!openedFromOutside() || localStorage.getItem(rememberKey)) return user
        await api.post('/api/auth/logout')
        forgetCsrfToken()
        return null
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null
        throw e
      }
    },
  })

/** Signs in, or creates an account and signs in to it. */
function useEnter<T extends object>(path: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (form: T & { rememberMe: boolean }) => api.post<SessionUser>(path, form),
    onSuccess: (user, { rememberMe }) => {
      forgetCsrfToken()
      if (rememberMe) localStorage.setItem(rememberKey, '1')
      else localStorage.removeItem(rememberKey)
      client.setQueryData(sessionKey, user)
    },
  })
}
export const useSignIn = () => useEnter<{ email: string; password: string }>('/api/auth/login')
export const useRegister = () => useEnter<{ displayName: string; email: string; password: string }>('/api/auth/register')

/** What the sign-in screen may offer. */
export const useAuthOptions = () =>
  useQuery({ queryKey: [...sessionKey, 'options'], staleTime: Infinity, queryFn: () => api.get<{ canSendEmail: boolean }>('/api/auth/options') })

export function useConfirmEmail() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (code: string) => api.post<SessionUser>('/api/auth/me/email/confirm', { code }),
    onSuccess: (user) => client.setQueryData(sessionKey, user),
  })
}

export function useSaveProfile() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (profile: { displayName: string; gitHubUsername: string | null }) => api.put<SessionUser>('/api/auth/me', profile),
    onSuccess: (user) => client.setQueryData(sessionKey, user),
  })
}

export function useDeleteAccount() {
  const client = useQueryClient()
  return useMutation({ mutationFn: (password: string) => api.post('/api/auth/me/delete', { password }), onSuccess: () => endSession(client) })
}

export function useSignOut() {
  const client = useQueryClient()
  return useMutation({ mutationFn: () => api.post('/api/auth/logout'), onSuccess: () => endSession(client) })
}

export const useToday = () => useQuery({ queryKey: ['today'], queryFn: () => api.get<Today>('/api/today') })
export const useRoadmap = () => useQuery({ queryKey: ['roadmap'], queryFn: () => api.get<Roadmap>('/api/roadmap') })
export const useApplications = () => useQuery({ queryKey: ['applications'], queryFn: () => api.get<ApplicationSummary[]>('/api/applications') })
export const useApplication = (id: string) =>
  useQuery({ queryKey: ['applications', id], queryFn: () => api.get<ApplicationDetail>(`/api/applications/${id}`) })
export const useCvs = () => useQuery({ queryKey: ['cvs'], queryFn: () => api.get<CvVersion[]>('/api/cvs') })
export const useQuestions = () => useQuery({ queryKey: ['questions'], queryFn: () => api.get<Question[]>('/api/interview/questions') })
export const useInterviews = () => useQuery({ queryKey: ['interviews'], queryFn: () => api.get<InterviewSessionSummary[]>('/api/interview/sessions') })
export const useInterview = (id: string) =>
  useQuery({ queryKey: ['interviews', id], queryFn: () => api.get<InterviewSession>(`/api/interview/sessions/${id}`) })
export const useSchedule = (from: string, to: string) =>
  useQuery({ queryKey: ['schedule', from, to], queryFn: () => api.get<ScheduleItem[]>(`/api/schedule?from=${from}&to=${to}`) })
export const useWallet = (month: string) =>
  useQuery({ queryKey: ['wallet', month], queryFn: () => api.get<Wallet>(`/api/wallet?month=${month}`) })

/** A write to the API. Everything on screen refreshes after it succeeds. */
export const useWrite = <TVariables, TResult = unknown>(write: (variables: TVariables) => Promise<TResult>) =>
  useMutation({ mutationFn: write })
