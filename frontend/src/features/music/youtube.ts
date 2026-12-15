/** The small part of the YouTube IFrame Player API this app uses. */
export interface YouTubePlayer {
  playVideo(): void
  pauseVideo(): void
  setVolume(volume: number): void
  isMuted(): boolean
  unMute(): void
  loadVideoById(options: { videoId: string; startSeconds: number; endSeconds: number }): void
  getPlayerState(): number
  getCurrentTime(): number
  seekTo(seconds: number, allowSeekAhead: boolean): void
  destroy(): void
}

export interface YouTubePlayerOptions {
  host: string
  videoId: string
  width: number
  height: number
  playerVars: Record<string, string | number>
  events: {
    onReady: () => void
    onStateChange: (event: { data: number }) => void
    onError: (event: { data: number }) => void
  }
}

export interface YouTubeApi {
  Player: new (element: HTMLElement, options: YouTubePlayerOptions) => YouTubePlayer
}

/** Player states, as the API numbers them. */
export const PlayerState = { Ended: 0, Playing: 1, Paused: 2 } as const

declare global {
  interface Window {
    YT?: YouTubeApi
    onYouTubeIframeAPIReady?: () => void
  }
}

let loading: Promise<YouTubeApi> | null = null

/** Adds YouTube's script once. Rejects when it is blocked or does not answer in time. */
export function loadYouTubeApi(timeoutMs = 15_000): Promise<YouTubeApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  loading ??= new Promise<YouTubeApi>((resolve, reject) => {
    const fail = (reason: string) => {
      loading = null
      reject(new Error(reason))
    }
    const timer = window.setTimeout(() => fail('YouTube did not answer'), timeoutMs)
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timer)
      if (window.YT?.Player) resolve(window.YT)
      else fail('YouTube API missing')
    }
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.async = true
    script.onerror = () => {
      window.clearTimeout(timer)
      script.remove()
      fail('YouTube script blocked')
    }
    document.head.append(script)
  })
  return loading
}
