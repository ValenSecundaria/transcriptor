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
    <div className="flex h-dvh min-h-dvh flex-col overflow-hidden bg-stone-50 text-stone-900 antialiased">
      <header className="mx-auto flex w-full max-w-2xl shrink-0 items-center justify-between px-5 pt-4 pb-2">
        <h1 className="font-display text-xl font-bold tracking-tight text-stone-900">
          Transcriptor
        </h1>

        <div
          aria-live="polite"
          className={`font-display inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold tracking-wide transition-colors ${
            isRecording
              ? 'border border-red-200/80 bg-red-50 text-red-700'
              : 'border border-stone-200/80 bg-white text-stone-600 shadow-2xs'
          }`}
        >
          <span className="relative flex h-2 w-2">
            {isRecording && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                isRecording ? 'bg-red-500' : 'bg-emerald-500'
              }`}
            />
          </span>
          <span>{isRecording ? 'Escuchando...' : 'Listo para dictar'}</span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 min-h-0 flex-col gap-3 px-4 pt-2 pb-3">
        {!isSupported && (
          <div
            role="alert"
            className="flex shrink-0 items-start gap-3 rounded-2xl border border-amber-200/90 bg-amber-50/90 p-3.5 text-sm font-medium text-amber-950"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
            <p className="leading-snug">
              Tu navegador no soporta dictado por voz. Abrí esta aplicación en{' '}
              <strong className="font-display font-semibold">Google Chrome</strong> para usar el
              micrófono.
            </p>
          </div>
        )}

        {(error || copyError) && (
          <div
            role="alert"
            className="flex shrink-0 items-start gap-3 rounded-2xl border border-red-200/90 bg-red-50/90 p-3.5 text-sm font-medium text-red-900"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
            <p className="leading-snug">{error ?? copyError}</p>
          </div>
        )}

        <section
          className={`flex flex-1 min-h-0 flex-col overflow-hidden rounded-3xl border bg-white shadow-[0_2px_16px_-4px_rgba(28,25,23,0.06)] transition-colors ${
            isRecording
              ? 'border-red-200/90 ring-2 ring-red-500/10'
              : 'border-stone-200/80 focus-within:border-stone-300'
          }`}
        >
          <textarea
            ref={textareaRef}
            aria-label="Texto transcripto"
            value={transcript}
            onChange={(event) => setTranscript(event.target.value)}
            placeholder={interimTranscript ? '' : 'Tocá «Grabar» y empezá a hablar...'}
            spellCheck
            className="flex-1 min-h-0 w-full resize-none bg-transparent p-5 font-sans text-lg leading-relaxed font-normal text-stone-900 antialiased placeholder:text-stone-400 focus:outline-none"
          />

          {interimTranscript && (
            <div className="shrink-0 border-t border-stone-100 bg-stone-50/70 px-5 py-3">
              <p
                aria-live="polite"
                className="font-sans text-lg leading-relaxed font-normal text-stone-400 antialiased"
              >
                {interimTranscript}
              </p>
            </div>
          )}
        </section>
      </main>

      <footer className="shrink-0 px-4 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-2.5">
          <button
            type="button"
            onClick={toggleRecording}
            disabled={!isSupported}
            className={`font-display flex min-h-15 w-full select-none items-center justify-center gap-3 rounded-2xl px-6 py-4 text-lg font-semibold tracking-tight text-white transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400 disabled:shadow-none ${
              isRecording
                ? 'bg-red-600 shadow-lg shadow-red-600/25 hover:bg-red-700 active:bg-red-800'
                : 'bg-blue-600 shadow-lg shadow-blue-600/20 hover:bg-blue-700 active:bg-blue-800'
            }`}
          >
            {isRecording ? (
              <>
                <Square className="h-5 w-5 shrink-0 fill-current" aria-hidden="true" />
                <span>Frenar</span>
              </>
            ) : (
              <>
                <Mic className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Grabar</span>
              </>
            )}
          </button>

          <div className="grid grid-cols-[1fr_auto] gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!hasText}
              className={`font-display flex min-h-13 select-none items-center justify-center gap-2 rounded-2xl px-5 py-3 text-base font-semibold transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:border-stone-200/60 disabled:bg-stone-100/80 disabled:text-stone-400 disabled:shadow-none ${
                isCopied
                  ? 'border border-emerald-600 bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                  : 'border border-stone-200/90 bg-white text-stone-800 shadow-2xs hover:bg-stone-100/80 active:bg-stone-100'
              }`}
            >
              {isCopied ? (
                <>
                  <Check className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                  <span>¡Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4.5 w-4.5 shrink-0 text-stone-500" aria-hidden="true" />
                  <span>Copiar texto</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleClear}
              disabled={!hasText}
              className="font-display flex min-h-13 select-none items-center justify-center gap-2 rounded-2xl border border-stone-200/70 bg-transparent px-4 py-3 text-base font-medium text-stone-500 transition-all hover:bg-stone-200/50 hover:text-stone-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:border-stone-200/50 disabled:text-stone-300"
            >
              <Trash2 className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              <span>Limpiar</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}
