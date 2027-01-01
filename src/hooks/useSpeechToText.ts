import { useCallback, useEffect, useRef, useState } from 'react'

type SpeechRecognitionConstructor = typeof SpeechRecognition

export interface UseSpeechToTextReturn {
  transcript: string
  interimTranscript: string
  isRecording: boolean
  isSupported: boolean
  error: string | null
  setTranscript: (value: string) => void
  startRecording: () => void
  stopRecording: () => void
  toggleRecording: () => void
  clearTranscript: () => void
}

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null
}

function appendTranscript(previous: string, addition: string): string {
  const cleanAddition = addition.trim()
  if (!cleanAddition) return previous
  if (!previous) return cleanAddition
  return /\s$/.test(previous)
    ? `${previous}${cleanAddition}`
    : `${previous} ${cleanAddition}`
}

function getFriendlyErrorMessage(errorCode: SpeechRecognitionErrorCode): string {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Permiso de micrófono denegado. Habilitalo desde la configuración del navegador.'
    case 'audio-capture':
      return 'No se detectó ningún micrófono disponible.'
    case 'network':
      return 'Sin conexión a internet. Verificá tu red e intentá nuevamente.'
    case 'language-not-supported':
      return 'El idioma español (Argentina) no está disponible en este dispositivo.'
    default:
      return 'Ocurrió un error al escuchar el micrófono. Intentá de nuevo.'
  }
}

export function useSpeechToText(): UseSpeechToTextReturn {
  const [transcript, setTranscript] = useState('')
  const [interimTranscript, setInterimTranscript] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isSupported = getSpeechRecognitionConstructor() !== null

  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const isRecordingRef = useRef(false)
  const wakeLockRef = useRef<WakeLockSentinel | null>(null)
  const restartTimeoutRef = useRef<number | null>(null)

  const clearRestartTimeout = useCallback(() => {
    if (restartTimeoutRef.current !== null) {
      window.clearTimeout(restartTimeoutRef.current)
      restartTimeoutRef.current = null
    }
  }, [])

  const requestWakeLock = useCallback(async () => {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return
    if (wakeLockRef.current && !wakeLockRef.current.released) return

    try {
      const sentinel = await navigator.wakeLock.request('screen')
      wakeLockRef.current = sentinel
      sentinel.addEventListener('release', () => {
        if (wakeLockRef.current === sentinel) {
          wakeLockRef.current = null
        }
      })
    } catch {
      // Silent fallback when Wake Lock is unavailable or rejected
    }
  }, [])

  const releaseWakeLock = useCallback(async () => {
    const sentinel = wakeLockRef.current
    wakeLockRef.current = null
    if (!sentinel || sentinel.released) return

    try {
      await sentinel.release()
    } catch {
      // Ignore release errors
    }
  }, [])

  const stopRecording = useCallback(() => {
    isRecordingRef.current = false
    setIsRecording(false)
    setInterimTranscript('')
    clearRestartTimeout()

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // Ignore if recognition is already stopped
      }
    }

    void releaseWakeLock()
  }, [clearRestartTimeout, releaseWakeLock])

  const startRecording = useCallback(() => {
    const SpeechRecognitionApi = getSpeechRecognitionConstructor()
    if (!SpeechRecognitionApi) {
      setError('Tu navegador no soporta dictado por voz. Abrí esta aplicación en Google Chrome.')
      return
    }

    if (isRecordingRef.current) return

    setError(null)
    clearRestartTimeout()

    if (!recognitionRef.current) {
      const recognition = new SpeechRecognitionApi()
      recognition.lang = 'es-AR'
      recognition.interimResults = true
      // Keep continuous=false and restart in onend to avoid Android Chrome pauses and duplicate phrases
      recognition.continuous = false

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let finalChunk = ''
        let interimChunk = ''

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i]
          const text = result[0]?.transcript ?? ''

          if (result.isFinal) {
            finalChunk = appendTranscript(finalChunk, text)
          } else {
            interimChunk += text
          }
        }

        if (finalChunk) {
          setTranscript((prev) => appendTranscript(prev, finalChunk))
        }
        setInterimTranscript(interimChunk.trim())
      }

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        if (event.error === 'no-speech' || event.error === 'aborted') {
          return
        }

        isRecordingRef.current = false
        setIsRecording(false)
        setInterimTranscript('')
        setError(getFriendlyErrorMessage(event.error))
        void releaseWakeLock()
      }

      recognition.onend = () => {
        setInterimTranscript('')

        if (!isRecordingRef.current) return

        // Restart automatically on Android Chrome after each utterance ends
        try {
          recognition.start()
        } catch {
          clearRestartTimeout()
          restartTimeoutRef.current = window.setTimeout(() => {
            if (!isRecordingRef.current) return
            try {
              recognition.start()
            } catch {
              isRecordingRef.current = false
              setIsRecording(false)
              void releaseWakeLock()
            }
          }, 150)
        }
      }

      recognitionRef.current = recognition
    }

    isRecordingRef.current = true
    setIsRecording(true)
    void requestWakeLock()

    try {
      recognitionRef.current.start()
    } catch {
      isRecordingRef.current = false
      setIsRecording(false)
      void releaseWakeLock()
      setError('No se pudo iniciar el micrófono. Intentá nuevamente.')
    }
  }, [clearRestartTimeout, releaseWakeLock, requestWakeLock])

  const toggleRecording = useCallback(() => {
    if (isRecordingRef.current) {
      stopRecording()
    } else {
      startRecording()
    }
  }, [startRecording, stopRecording])

  const updateTranscript = useCallback((value: string) => {
    setTranscript(value)
    setInterimTranscript('')
  }, [])

  const clearTranscript = useCallback(() => {
    setTranscript('')
    setInterimTranscript('')
    setError(null)
  }, [])

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isRecordingRef.current) {
        void requestWakeLock()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [requestWakeLock])

  useEffect(() => {
    return () => {
      isRecordingRef.current = false
      clearRestartTimeout()

      if (recognitionRef.current) {
        recognitionRef.current.onresult = null
        recognitionRef.current.onerror = null
        recognitionRef.current.onend = null
        try {
          recognitionRef.current.abort()
        } catch {
          // Ignore abort errors on unmount
        }
        recognitionRef.current = null
      }

      void releaseWakeLock()
    }
  }, [clearRestartTimeout, releaseWakeLock])

  return {
    transcript,
    interimTranscript,
    isRecording,
    isSupported,
    error,
    setTranscript: updateTranscript,
    startRecording,
    stopRecording,
    toggleRecording,
    clearTranscript,
  }
}
