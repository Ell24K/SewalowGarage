import { useState } from 'react'
import { Disc3, Pause, Play, Plus, Radio, Repeat, Square, Trash2, Volume2 } from 'lucide-react'
import { PageHeader } from '../components/AdminUI'
import { Alert } from '../../components/ui/Layout'
import { Button } from '../../components/ui/Button'
import { Field, TextInput } from '../../components/ui/Field'
import { extractYoutubeId, useMusic } from '../context/MusicContext'
import { cn } from '../../lib/format'

function formatSecs(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

export function MusicStationPage() {
  const {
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
    setVolume,
    setLoop,
    seek,
  } = useMusic()

  const [url, setUrl] = useState('')
  const [title, setTitle] = useState('')
  const [inputError, setInputError] = useState<string | null>(null)

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    setInputError(null)
    const trimmed = url.trim()
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      setInputError('Enter a valid http:// or https:// audio or YouTube URL.')
      return
    }
    addTrack(trimmed, title)
    setUrl('')
    setTitle('')
  }

  const ytId = currentTrack ? extractYoutubeId(currentTrack.url) : null

  return (
    <>
      <PageHeader
        title="Music Station"
        description="Play music or radio streams directly in the admin panel via URL. Playback continues across admin pages."
      />

      {error ? (
        <div className="mb-4">
          <Alert tone="warning">{error}</Alert>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-5">
          <form onSubmit={handleAdd} className="border border-garage-700 bg-garage-900 p-5">
            <div className="mb-4 flex items-center gap-2">
              <Radio className="size-4 text-orange" />
              <p className="label-eyebrow">Load music from URL</p>
            </div>
            <div className="space-y-3">
              <Field label="Music / Stream URL" required hint="Direct MP3, OGG, WAV, radio stream, or YouTube URL">
                <TextInput
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com/track.mp3 or https://youtu.be/..."
                />
              </Field>
              <Field label="Track title" hint="Optional">
                <TextInput
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Garage Lofi Beats"
                />
              </Field>
              {inputError ? <Alert tone="danger">{inputError}</Alert> : null}
              <Button type="submit" icon={<Plus className="size-4" />}>
                Play &amp; save to station
              </Button>
            </div>
          </form>

          <div className="border border-garage-700 bg-garage-900">
            <div className="flex items-center justify-between border-b border-garage-700 px-4 py-3">
              <p className="label-eyebrow">Saved station playlist ({tracks.length})</p>
            </div>
            {tracks.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-garage-400">
                No tracks saved yet. Paste a music URL above to start listening.
              </p>
            ) : (
              <ul className="divide-y divide-garage-800">
                {tracks.map((track) => {
                  const isCurrent = currentTrack?.id === track.id
                  return (
                    <li
                      key={track.id}
                      className={cn(
                        'flex items-center justify-between gap-3 px-4 py-3 transition-colors',
                        isCurrent ? 'bg-orange/8' : 'hover:bg-garage-950/60',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => playTrack(track)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <span
                          className={cn(
                            'grid size-8 shrink-0 place-items-center border',
                            isCurrent ? 'border-orange text-orange' : 'border-garage-700 text-garage-400',
                          )}
                        >
                          {isCurrent && playing ? (
                            <Disc3 className="size-4 animate-spin" />
                          ) : (
                            <Play className="size-3.5" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className={cn('truncate text-sm', isCurrent ? 'text-amber' : 'text-offwhite')}>
                            {track.title}
                          </p>
                          <p className="truncate font-mono text-[10px] text-garage-500">{track.url}</p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTrack(track.id)}
                        className="p-1.5 text-garage-500 hover:text-signal-red"
                        aria-label={`Remove ${track.title}`}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>

        <div className="border border-garage-700 bg-garage-900 p-5">
          <p className="label-eyebrow mb-4">Now playing</p>
          {currentTrack ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3 border border-garage-800 bg-garage-950 p-4">
                <Disc3 className={cn('size-8 shrink-0 text-orange', playing ? 'animate-spin' : '')} />
                <div className="min-w-0">
                  <p className="truncate font-display text-xl text-offwhite">{currentTrack.title}</p>
                  <p className="truncate font-mono text-[10px] text-garage-500">{currentTrack.url}</p>
                </div>
              </div>

              {ytId ? (
                <div className="aspect-video w-full overflow-hidden border border-garage-800 bg-black">
                  <iframe
                    src={`https://www.youtube.com/embed/${ytId}?autoplay=${playing ? 1 : 0}&loop=${loop ? 1 : 0}`}
                    title={currentTrack.title}
                    allow="autoplay; encrypted-media"
                    className="size-full"
                  />
                </div>
              ) : (
                <>
                  <div className="space-y-1">
                    <input
                      type="range"
                      min={0}
                      max={duration || 100}
                      value={currentTime}
                      onChange={(e) => seek(Number(e.target.value))}
                      className="w-full accent-orange"
                    />
                    <div className="flex justify-between font-mono text-[10px] text-garage-500">
                      <span>{formatSecs(currentTime)}</span>
                      <span>{duration > 0 ? formatSecs(duration) : 'LIVE / STREAM'}</span>
                    </div>
                  </div>
                </>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2">
                  <Button size="sm" onClick={togglePlay} icon={playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}>
                    {playing ? 'Pause' : 'Play'}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={stop} icon={<Square className="size-3.5" />}>
                    Stop
                  </Button>
                  <button
                    type="button"
                    onClick={() => setLoop(!loop)}
                    className={cn(
                      'grid size-8 place-items-center border transition-colors',
                      loop ? 'border-orange text-orange' : 'border-garage-700 text-garage-400 hover:text-offwhite',
                    )}
                    title="Toggle loop"
                    aria-label="Toggle loop"
                  >
                    <Repeat className="size-3.5" />
                  </button>
                </div>

                {!ytId ? (
                  <div className="flex items-center gap-2">
                    <Volume2 className="size-4 text-garage-400" />
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={volume}
                      onChange={(e) => setVolume(Number(e.target.value))}
                      className="w-24 accent-orange"
                      aria-label="Volume"
                    />
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-garage-400">
              No track active. Add a URL or click a track from the playlist.
            </p>
          )}
        </div>
      </div>
    </>
  )
}
