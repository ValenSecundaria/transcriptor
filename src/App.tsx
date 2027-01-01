import { useEffect, useRef, useState } from 'react'
import { AlertCircle, Check, Copy, Mic, Square, Trash2 } from 'lucide-react'
import { useSpeechToText } from './hooks/useSpeechToText'

function combineTranscript(confirmed: string, interim: string): string {
  if (!interim) return confirmed
  if (!confirmed) return interim
  return /\s$/.test(confirmed) ? `${confirmed}${interim}` : `${confirmed} ${interim}`
}

export default function App() {
  const {
    transcript,
    interimTranscript,
    isRecording,
    isSupported,
    error,
    setTranscript,
    toggleRecording,
    clearTranscript,
  } = useSpeechToText()

  const [isCopied, setIsCopied] = useState(false)
  const [copyError, setCopyError] = useState<string | null>(null)
  const copyTimeoutRef = useRef<number | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  const displayText = combineTranscript(transcript, interimTranscript)
  const hasText = displayText.trim().length > 0

  useEffect(() => {
    if (isRecording && textareaRef.current) {
      textareaRef.current.scrollTop = textareaRef.current.scrollHeight
    }
  }, [displayText, isRecording])

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current)
      }
    }
  }, [])

  const handleCopy = async () => {
    if (!hasText) return
    setCopyError(null)

    try {
      await navigator.clipboard.writeText(displayText.trim())
      setIsCopied(true)
      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current)
      }
      copyTimeoutRef.current = window.setTimeout(() => {
        setIsCopied(false)
        copyTimeoutRef.current = null
      }, 2000)
    } catch {
      setCopyError('No se pudo copiar el texto al portapapeles.')
    }
  }

  const handleClear = () => {
    if (!hasText) return
    if (window.confirm('¿Querés borrar todo el texto?')) {
      clearTranscript()
      setIsCopied(false)
      setCopyError(null)
    }
  }

  return (
    <div className="flex h-dvh min-h-dvh flex-col bg-slate-50 text-slate-900">
      <header className="flex shrink-0 items-center justify-between bg-slate-900 px-4 py-3 text-white shadow-sm">
        <h1 className="text-xl font-bold tracking-tight">Transcriptor</h1>

        <div
          aria-live="polite"
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${
            isRecording
              ? 'bg-red-500/20 text-red-200 ring-1 ring-red-400/40'
              : 'bg-slate-800 text-slate-200 ring-1 ring-slate-700'
          }`}
        >
          <span className="relative flex h-2.5 w-2.5">
            {isRecording && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                isRecording ? 'bg-red-500' : 'bg-emerald-400'
              }`}
            />
          </span>
          <span>{isRecording ? 'Escuchando...' : 'Listo para dictar'}</span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 min-h-0 flex-col gap-3 p-4">
        {!isSupported && (
          <div
            role="alert"
            className="flex shrink-0 items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-sm font-medium text-amber-950"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
            <p>
              Tu navegador no soporta dictado por voz. Abrí esta aplicación en{' '}
              <strong className="font-bold">Google Chrome</strong> para usar el micrófono.
            </p>
          </div>
        )}

        {(error || copyError) && (
          <div
            role="alert"
            className="flex shrink-0 items-start gap-3 rounded-2xl border border-red-300 bg-red-50 p-3.5 text-sm font-medium text-red-900"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
            <p>{error ?? copyError}</p>
          </div>
        )}

        <textarea
          ref={textareaRef}
          aria-label="Texto transcripto"
          value={displayText}
          onChange={(event) => setTranscript(event.target.value)}
          placeholder="Tocá «Grabar» y empezá a hablar..."
          spellCheck
          className="flex-1 min-h-0 w-full resize-none rounded-2xl border-2 border-slate-200 bg-white p-4 text-xl leading-relaxed text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
        />
      </main>

      <footer className="shrink-0 border-t border-slate-200 bg-white px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
          <button
            type="button"
            onClick={toggleRecording}
            disabled={!isSupported}
            className={`flex min-h-16 w-full select-none items-center justify-center gap-3 rounded-2xl px-6 py-4 text-xl font-bold text-white shadow-sm transition active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 ${
              isRecording
                ? 'bg-red-600 hover:bg-red-700 active:bg-red-800'
                : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800'
            }`}
          >
            {isRecording ? (
              <>
                <Square className="h-6 w-6 fill-current" aria-hidden="true" />
                <span>Frenar</span>
              </>
            ) : (
              <>
                <Mic className="h-6 w-6" aria-hidden="true" />
                <span>Grabar</span>
              </>
            )}
          </button>

          <div className="grid grid-cols-[1fr_auto] gap-3">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!hasText}
              className={`flex min-h-14 select-none items-center justify-center gap-2.5 rounded-2xl px-5 py-3 text-lg font-semibold transition active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 ${
                isCopied
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-900 text-white hover:bg-slate-800 active:bg-slate-950'
              }`}
            >
              {isCopied ? (
                <>
                  <Check className="h-5 w-5" aria-hidden="true" />
                  <span>¡Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="h-5 w-5" aria-hidden="true" />
                  <span>Copiar texto</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleClear}
              disabled={!hasText}
              className="flex min-h-14 select-none items-center justify-center gap-2 rounded-2xl border-2 border-slate-200 bg-white px-5 py-3 text-lg font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.99] active:bg-slate-200 disabled:cursor-not-allowed disabled:border-slate-100 disabled:bg-slate-50 disabled:text-slate-300"
            >
              <Trash2 className="h-5 w-5" aria-hidden="true" />
              <span>Limpiar</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}
