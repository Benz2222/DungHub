// Mirrors the DTOs in DungHub.Business. Dates are yyyy-MM-dd, instants are ISO strings in UTC.

export type AiProvider = 'None' | 'Gemini' | 'Ollama'
export interface SessionUser { displayName: string; email: string; gitHubUsername: string | null; aiProvider: AiProvider; needsEmailConfirmation: boolean }

export interface RoadmapTask { id: string; phaseId: string; title: string; link: string | null; completedAt: string | null }
export interface RoadmapPhase {
  id: string
  title: string
  startDate: string
  endDate: string
  isParallel: boolean
  isCurrent: boolean
  completedCount: number
  totalCount: number
  percent: number
  tasks: RoadmapTask[]
}
export interface Certificate {
  id: string
  taskId: string | null
  name: string
  issuer: string
  issuedOn: string
  credentialUrl: string | null
}
export interface Roadmap { phases: RoadmapPhase[]; certificates: Certificate[] }

export type ApplicationStatus = 'Saved' | 'Applied' | 'Interview' | 'Offer' | 'Rejected' | 'Withdrawn'
export interface ApplicationSummary {
  id: string
  company: string
  position: string
  status: ApplicationStatus
  appliedOn: string | null
  interviewAt: string | null
  latestScore: number | null
}
export interface ApplicationInput {
  company: string
  position: string
  status: ApplicationStatus
  jobUrl: string | null
  jobDescription: string | null
  appliedOn: string | null
  interviewAt: string | null
  note: string | null
}
export interface JdAnalysis {
  id: string
  cvVersionId: string
  cvName: string
  score: number
  matchedSkills: string[]
  missingSkills: string[]
  suggestions: string[]
  provider: AiProvider
  model: string
  createdAt: string
}
export interface ApplicationDetail extends ApplicationInput {
  id: string
  events: { fromStatus: ApplicationStatus | null; toStatus: ApplicationStatus; occurredAt: string }[]
  analyses: JdAnalysis[]
}
export interface CvVersion { id: string; name: string; contentText: string; isCurrent: boolean; updatedAt: string }

export interface Question { id: string; topic: string; question: string; myAnswer: string | null }
export interface InterviewSessionSummary {
  id: string
  title: string
  startedAt: string
  finishedAt: string | null
  averageScore: number | null
}
export interface InterviewAnswer {
  id: string
  questionText: string
  answer: string | null
  score: number | null
  feedback: string | null
}
export interface InterviewSession {
  id: string
  applicationId: string | null
  title: string
  startedAt: string
  finishedAt: string | null
  summary: string | null
  answers: InterviewAnswer[]
}

export type ScheduleType = 'Class' | 'Exam' | 'Deadline' | 'Interview' | 'Other'
export interface ScheduleInput {
  title: string
  type: ScheduleType
  startsAt: string
  endsAt: string | null
  location: string | null
  reminderDays: number[]
}
export interface ScheduleItem extends ScheduleInput { id: string; applicationId: string | null }
export interface DueReminder { scheduleItemId: string; title: string; type: ScheduleType; startsAt: string; isPast: boolean }

export type Tone = 'orange' | 'purple' | 'green' | 'yellow' | 'blue' | 'red'
export type CategoryIcon = 'food' | 'home' | 'bus' | 'book' | 'game' | 'other'
export interface Category { id: string; name: string; color: Tone; icon: CategoryIcon }
export type ExpenseSource = 'Manual' | 'QuickEntry' | 'Receipt'
export interface ExpenseInput { categoryId: string; title: string; amount: number; spentOn: string; source: ExpenseSource }
export interface Expense extends ExpenseInput { id: string }
export interface ExpenseDraft extends Omit<ExpenseInput, 'categoryId'> { categoryId: string | null }
export interface Spending {
  categoryId: string | null
  spent: number
  budget: number | null
  percent: number | null
  alert: 'None' | 'Near' | 'Over'
}
export interface Wallet {
  month: string
  total: Spending
  byCategory: Spending[]
  categories: Category[]
  expenses: Expense[]
  history: { month: string; total: number }[]
}

export interface Coding { gitHubConfigured: boolean; commitsThisWeek: number; leetcodeDoneToday: boolean; leetcodeStreak: number }
export interface Today {
  date: string
  phases: RoadmapPhase[]
  waitingApplications: number
  spending: Spending
  upcoming: ScheduleItem[]
  reminders: DueReminder[]
  coding: Coding
}
