import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

export interface MusicTrack {
  id: string
  title: string
  url: string
  addedAt: string
}

interface MusicState {
  tracks: MusicTrack[]
  currentTrack: MusicTrack | null
  playing: boolean
  volume: number
  loop: boolean
  error: string | null
  currentTime: number
  duration: number
  addTrack: (url: string, title?: string) => void
  removeTrack: (id: string) => void
  playTrack: (track: MusicTrack) => void
  togglePlay: () => void
  stop: () => void
  setVolume: (v: number) => void
  setLoop: (l: boolean) => void
  seek: (time: number) => void
}

const STORAGE_KEY = 'sg_admin_music_station'
const MusicContext = createContext<MusicState | null>(null)

export function extractYoutubeId(url: string): string | null {
  try {
    const u = new URL(url)
    if (u.hostname.includes('youtu.be')) {
      return u.pathname.replace('/', '').slice(0, 11) || null
    }
    if (u.hostname.includes('youtube.com')) {
      return u.searchParams.get('v')
    }
  } catch {
    // ignore invalid URL
  }
  return null
}

function deriveTitle(url: string): string {
  try {
    const u = new URL(url)
    const last = u.pathname.split('/').filter(Boolean).pop()
    if (last) return decodeURIComponent(last).replace(/\.[a-z0-9]{2,4}$/i, '')
    return u.hostname
  } catch {
    return 'Audio Stream'
  }
}

export function MusicProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [tracks, setTracks] = useState<MusicTrack[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) return JSON.parse(raw) as MusicTrack[]
    } catch {
      // ignore
    }
    return []
  })
  const [currentTrack, setCurrentTrack] = useState<MusicTrack | null>(null)
  const [playing, setPlaying] = useState(false)
  const [volume, setVolumeState] = useState(0.7)
  const [loop, setLoopState] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks))
    } catch {
      // ignore
    }
  }, [tracks])

  useEffect(() => {
    const audio = new Audio()
    audio.volume = volume
    audio.loop = loop
    audioRef.current = audio

    const onTime = () => setCurrentTime(audio.currentTime || 0)
    const onDuration = () => setDuration(Number.isFinite(audio.duration) ? audio.duration : 0)
    const onEnded = () => {
      if (!audio.loop) setPlaying(false)
    }
    const onError = () => {
      setError('Could not play this audio URL directly. Check CORS or try a direct MP3/stream URL.')
      setPlaying(false)
    }

    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('loadedmetadata', onDuration)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('error', onError)

    return () => {
      audio.pause()
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('loadedmetadata', onDuration)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('error', onError)
    }
  }, [])

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume
  }, [volume])

  useEffect(() => {
    if (audioRef.current) audioRef.current.loop = loop
  }, [loop])

  const playTrack = useCallback((track: MusicTrack) => {
    setError(null)
    setCurrentTrack(track)
    const ytId = extractYoutubeId(track.url)
    if (ytId) {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.src = ''
      }
      setPlaying(true)
      return
    }
    const audio = audioRef.current
    if (!audio) return
    audio.src = track.url
    audio.play()
      .then(() => setPlaying(true))
      .catch(() => {
        setError('Playback blocked or unsupported URL. Make sure the URL points to an audio file/stream.')
        setPlaying(false)
      })
  }, [])

  const addTrack = useCallback(
    (url: string, title?: string) => {
      const cleanUrl = url.trim()
      if (!cleanUrl) return
      const track: MusicTrack = {
        id: `trk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: title?.trim() || deriveTitle(cleanUrl),
        url: cleanUrl,
        addedAt: new Date().toISOString(),
      }
      setTracks((prev) => [track, ...prev])
      playTrack(track)
    },
    [playTrack],
  )

  const removeTrack = useCallback(
    (id: string) => {
      setTracks((prev) => prev.filter((t) => t.id !== id))
      if (currentTrack?.id === id) {
        audioRef.current?.pause()
        setCurrentTrack(null)
        setPlaying(false)
      }
    },
    [currentTrack?.id],
  )

  const togglePlay = useCallback(() => {
    if (!currentTrack) return
    if (extractYoutubeId(currentTrack.url)) {
      setPlaying((prev) => !prev)
      return
    }
    const audio = audioRef.current
    if (!audio) return
    if (playing) {
      audio.pause()
      setPlaying(false)
    } else {
      audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    }
  }, [currentTrack, playing])

  const stop = useCallback(() => {
    audioRef.current?.pause()
    if (audioRef.current) audioRef.current.currentTime = 0
    setPlaying(false)
    setCurrentTrack(null)
  }, [])

  const seek = useCallback((time: number) => {
    if (audioRef.current && Number.isFinite(time)) {
      audioRef.current.currentTime = time
      setCurrentTime(time)
    }
  }, [])

  return (
    <MusicContext.Provider
      value={{
        tracks,
        currentTrack,
        playing,
        volume,
        loop,
        error,
        currentTime,
        duration,
        addTrack,
        removeTrack,
        playTrack,
        togglePlay,
        stop,
        setVolume: setVolumeState,
        setLoop: setLoopState,
        seek,
      }}
    >
      {children}
    </MusicContext.Provider>
  )
}

export function useMusic(): MusicState {
  const ctx = useContext(MusicContext)
  if (!ctx) throw new Error('useMusic must be used inside MusicProvider')
  return ctx
}
