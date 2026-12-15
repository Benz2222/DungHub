import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { loadYouTubeApi, PlayerState, type YouTubePlayer } from './youtube'

/** YouTube video e58VvFouyoY, only 5:48 to 8:50, looped. */
export const track = { videoId: 'e58VvFouyoY', start: 348, end: 530 } as const
export const musicKey = 'music'
export const volumeKey = 'music-volume'
const defaultVolume = 30
const fadeOutSeconds = 5
const fadeInSeconds = 3

/**
 * The volume to give YouTube for a slider position from 0 to 100, during a fade from 0 to 1.
 * YouTube turns its volume straight into loudness (50 is half the sound wave), but ears hear in steps of
 * ratio, so the slider follows a square: every stretch of the slider sounds like the same step down.
 * YouTube only takes whole numbers, so the lowest positions all play at 1, and only 0 is silent.
 */
export function playerVolume(slider: number, fade = 1) {
  if (slider <= 0 || fade <= 0) return 0
  const level = Math.min(slider, 100) / 100
  return Math.max(1, Math.round(100 * level * level * Math.min(fade, 1)))
}

/** Sets the volume, and lifts YouTube's own mute, which it turns on by itself at volume 0. */
function setSound(player: YouTubePlayer, volume: number) {
  if (volume > 0 && player.isMuted()) player.unMute()
  player.setVolume(volume)
}

/** How loud the music is at second `time`, from 0 to 1: it fades in after 5:48 and out before 8:50. */
export function fadeAt(time: number) {
  const fadeIn = (time - track.start) / fadeInSeconds
  const fadeOut = (track.end - time) / fadeOutSeconds
  return Math.min(1, Math.max(0, Math.min(fadeIn, fadeOut)))
}

type Status = 'idle' | 'loading' | 'waiting' | 'playing' | 'error'

interface Music {
  on: boolean
  status: Status
  volume: number
  toggle: () => void
  changeVolume: (volume: number) => void
}

const MusicContext = createContext<Music | null>(null)

function savedVolume() {
  const value = Number(localStorage.getItem(volumeKey))
  return localStorage.getItem(volumeKey) !== null && Number.isFinite(value) ? Math.min(100, Math.max(0, Math.round(value))) : defaultVolume
}

/**
 * Holds the one YouTube player for the whole app, so moving between pages, or signing in, never stops the music.
 * Music is on unless the visitor turned it off before. Browsers block sound until the visitor
 * clicks or types, so when they do, the music starts.
 */
export function MusicProvider({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(() => localStorage.getItem(musicKey) !== 'off')
  const [status, setStatus] = useState<Status>('idle')
  const [volume, setVolume] = useState(savedVolume)
  const host = useRef<HTMLDivElement>(null)
  const player = useRef<YouTubePlayer | null>(null)
  const ready = useRef(false)
  const started = useRef(false)
  const wanted = useRef(on)
  const level = useRef(volume)

  const fail = useCallback(() => {
    player.current?.destroy()
    player.current = null
    ready.current = false
    started.current = false
    setStatus('error')
  }, [])

  useEffect(() => {
    if (!on || status === 'error' || started.current) return
    started.current = true
    setStatus('loading')
    loadYouTubeApi()
      .then(api => {
        if (player.current || !host.current) return
        const element = document.createElement('div')
        host.current.replaceChildren(element)
        player.current = new api.Player(element, {
          host: 'https://www.youtube-nocookie.com',
          videoId: track.videoId,
          // YouTube asks embedded players to be at least 200 by 200 pixels, or it may refuse to play.
          width: 200,
          height: 200,
          playerVars: { start: track.start, end: track.end, autoplay: 0, controls: 0, disablekb: 1, playsinline: 1, rel: 0, origin: window.location.origin },
          events: {
            onReady: () => {
              ready.current = true
              player.current?.setVolume(0)
              setStatus('waiting')
              if (wanted.current) player.current?.playVideo()
            },
            onStateChange: ({ data }) => {
              if (data === PlayerState.Playing) setStatus(wanted.current ? 'playing' : 'waiting')
              else if (data === PlayerState.Ended && wanted.current) {
                player.current?.setVolume(0)
                player.current?.loadVideoById({ videoId: track.videoId, startSeconds: track.start, endSeconds: track.end })
              } else if (data === PlayerState.Paused) setStatus('waiting')
            },
            onError: fail,
          },
        })
        // A hidden player: screen readers and the Tab key skip it.
        const frame = host.current.querySelector('iframe')
        frame?.setAttribute('title', 'Nhạc nền')
        frame?.setAttribute('tabindex', '-1')
      })
      .catch(fail)
  }, [on, status, fail])

  // While playing: fade near both ends, and jump back to 5:48 just before 8:50.
  // The player's own end time still loops the music when a background tab slows this timer down.
  useEffect(() => {
    if (status !== 'playing') return
    const timer = window.setInterval(() => {
      const current = player.current
      if (!current) return
      const time = current.getCurrentTime()
      if (time >= track.end - 0.3) {
        current.setVolume(0)
        current.seekTo(track.start, true)
        return
      }
      setSound(current, playerVolume(level.current, fadeAt(time)))
    }, 200)
    return () => window.clearInterval(timer)
  }, [status])

  // Until the browser lets sound play, try again on the visitor's next click or key press.
  useEffect(() => {
    if (!on || status === 'playing' || status === 'error') return
    const retry = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('.music')) return
      if (ready.current) player.current?.playVideo()
    }
    document.addEventListener('pointerdown', retry, true)
    document.addEventListener('keydown', retry, true)
    return () => {
      document.removeEventListener('pointerdown', retry, true)
      document.removeEventListener('keydown', retry, true)
    }
  }, [on, status])

  useEffect(() => () => {
    player.current?.destroy()
    player.current = null
  }, [])

  const toggle = useCallback(() => {
    if (status === 'error') {
      wanted.current = true
      setOn(true)
      localStorage.setItem(musicKey, 'on')
      setStatus('idle')
      return
    }
    const next = !on
    wanted.current = next
    setOn(next)
    localStorage.setItem(musicKey, next ? 'on' : 'off')
    if (!ready.current) return
    if (next) player.current?.playVideo()
    else player.current?.pauseVideo()
  }, [on, status])

  const changeVolume = useCallback((value: number) => {
    level.current = value
    setVolume(value)
    localStorage.setItem(volumeKey, String(value))
    if (ready.current && player.current) setSound(player.current, playerVolume(value, fadeAt(player.current.getCurrentTime())))
  }, [])

  const value = useMemo(() => ({ on, status, volume, toggle, changeVolume }), [on, status, volume, toggle, changeVolume])
  return (
    <MusicContext.Provider value={value}>
      {children}
      <div className="music-player" ref={host} aria-hidden />
    </MusicContext.Provider>
  )
}

export function useMusic() {
  const music = useContext(MusicContext)
  if (!music) throw new Error('MusicProvider is missing')
  return music
}

/** The on/off button and a small volume slider, for the top bar. */
export function MusicControls() {
  const { on, status, volume, toggle, changeVolume } = useMusic()
  const failed = status === 'error'
  const label = failed ? 'Không phát được nhạc' : on ? 'Tắt nhạc' : 'Bật nhạc'
  return (
    <div className={`music${failed ? ' failed' : ''}`}>
      <button
        type="button"
        onClick={toggle}
        aria-label={failed ? 'Không phát được nhạc, bấm để thử lại' : `${label} nền`}
        title={failed ? 'Không phát được nhạc, bấm để thử lại' : undefined}
      >
        <span className="music-icon" aria-hidden>🎵</span>
        <span className="music-label">{label}</span>
      </button>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={volume}
        onChange={event => changeVolume(Number(event.target.value))}
        aria-label="Âm lượng nhạc"
        aria-valuetext={`${volume}%`}
        disabled={failed}
      />
    </div>
  )
}
