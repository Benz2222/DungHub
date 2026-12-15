import { IconBriefcase, IconCalendar, IconHome, IconLogout, IconMap, IconMoon, IconSun, IconUser, IconWallet } from '@tabler/icons-react'
import { useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes } from 'react-router'
import { useSession, useSignOut } from './api/hooks'
import type { SessionUser } from './api/types'
import { Creature } from './components/Creatures'
import { Beach, Sparkles } from './components/Sea'
import { QueryView } from './components/ui'
import { AccountDialog } from './features/auth/AccountDialog'
import { LoginPage } from './features/auth/LoginPage'
import { TodayPage } from './features/home/TodayPage'
import { InterviewPage } from './features/interview/InterviewPage'
import { QuestionsPage } from './features/interview/QuestionsPage'
import { ApplicationPage } from './features/jobs/ApplicationPage'
import { CvsPage } from './features/jobs/CvsPage'
import { JobsPage } from './features/jobs/JobsPage'
import { RoadmapPage } from './features/roadmap/RoadmapPage'
import { SchedulePage } from './features/schedule/SchedulePage'
import { MusicControls, MusicProvider } from './features/music/Music'
import { WalletPage } from './features/wallet/WalletPage'

const pages = [
  { to: '/', label: 'Hôm nay', Icon: IconHome },
  { to: '/lo-trinh', label: 'Lộ trình', Icon: IconMap },
  { to: '/xin-viec', label: 'Xin việc', Icon: IconBriefcase },
  { to: '/lich-hoc', label: 'Lịch học', Icon: IconCalendar },
  { to: '/vi', label: 'Ví', Icon: IconWallet },
]

/** The music lives here, above sign-in and the pages, so changing page never stops it. */
export function App() {
  return <MusicProvider><Pages /></MusicProvider>
}

function Pages() {
  const session = useSession()
  if (session.data === undefined) return <main className="main loading"><QueryView query={session}>{() => null}</QueryView></main>
  return session.data ? <Shell user={session.data} /> : <LoginPage />
}

function Shell({ user }: { user: SessionUser }) {
  const [account, setAccount] = useState(false)
  const signOut = useSignOut()
  return (
    <div className="shell">
      <div className="nav">
        <Link className="brand" to="/"><Creature name="whale" />DungHub</Link>
        <nav className="nav-links" aria-label="Menu chính">
          {pages.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} end={to === '/'}><Icon size={22} aria-hidden />{label}</NavLink>
          ))}
        </nav>
        <div className="nav-tools">
          <MusicControls />
          <button onClick={() => setAccount(true)}><IconUser size={20} aria-hidden /><span>Tài khoản</span></button>
          <ThemeButton />
          <button onClick={() => signOut.mutate()}><IconLogout size={20} aria-hidden /><span>Đăng xuất</span></button>
        </div>
      </div>
      <main className="main">
        <Sparkles />
        <Routes>
          <Route path="/" element={<TodayPage />} />
          <Route path="/lo-trinh" element={<RoadmapPage />} />
          <Route path="/xin-viec" element={<JobsPage />} />
          <Route path="/xin-viec/cau-hoi" element={<QuestionsPage />} />
          <Route path="/xin-viec/cv" element={<CvsPage />} />
          <Route path="/xin-viec/phong-van/:id" element={<InterviewPage />} />
          <Route path="/xin-viec/:id" element={<ApplicationPage />} />
          <Route path="/lich-hoc" element={<SchedulePage />} />
          <Route path="/vi" element={<WalletPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Beach />
      </main>
      {account && <AccountDialog user={user} onClose={() => setAccount(false)} />}
    </div>
  )
}

function ThemeButton() {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark')
  function toggle() {
    const theme = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = theme
    localStorage.setItem('theme', theme)
    setDark(!dark)
  }
  return (
    <button onClick={toggle}>
      {dark ? <IconSun size={20} aria-hidden /> : <IconMoon size={20} aria-hidden />}
      <span>{dark ? 'Nền sáng' : 'Nền tối'}</span>
    </button>
  )
}
