import { MutationCache, QueryCache, QueryClient, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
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

const infoQuery = queryOptions({
  queryKey: ['info'],
  staleTime: Infinity,
  queryFn: () => api.get<{ demoMode: boolean }>('/api/auth/info'),
})

/** True when the page was opened from a link or the address bar, false after a reload or the back button. */
const openedFromLink = () => {
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  return entry?.type === 'navigate'
}

/** The signed-in user, or null. The demo link always starts at the sign-in screen, even if the last visit is still signed in. */
export const useSession = () =>
  useQuery({
    queryKey: sessionKey,
    staleTime: Infinity,
    queryFn: async ({ client }) => {
      if (openedFromLink() && (await client.ensureQueryData(infoQuery)).demoMode) return null
      try {
        return await api.get<SessionUser>('/api/auth/me')
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null
        throw e
      }
    },
  })

export const useDemoMode = () => useQuery(infoQuery).data?.demoMode ?? false

export function useSignIn() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (credentials: { email: string; password: string } | 'demo') =>
      credentials === 'demo' ? api.post<SessionUser>('/api/auth/demo') : api.post<SessionUser>('/api/auth/login', credentials),
    onSuccess: (user) => {
      forgetCsrfToken()
      client.setQueryData(sessionKey, user)
    },
  })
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
