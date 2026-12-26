
import { useState } from 'react'

type Flashcard = {
  question: string
  answer: string
}

function Flashcards() {
  const [file, setFile] = useState<File | null>(null)
  const [flashcards, setFlashcards] = useState<Flashcard[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [showAnswer, setShowAnswer] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [studiedCards, setStudiedCards] = useState<number[]>([])

  const generateFlashcards = async () => {
    if (!file) {
      setError('Please select a PDF file.')
      return
    }

    const token = localStorage.getItem('access_token')

    if (!token) {
      setError('Please login to generate flashcards.')
      return
    }

    setLoading(true)
    setError('')
    setFlashcards([])
    setCurrentIndex(0)
    setShowAnswer(false)
    setStudiedCards([])

    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await fetch(
        'http://127.0.0.1:8000/flashcards',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to generate flashcards.')
      }

      setFlashcards(data.flashcards)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleCardFlip = async () => {
    if (showAnswer) {
      setShowAnswer(false)
      return
    }

    setShowAnswer(true)

    if (studiedCards.includes(currentIndex)) {
      return
    }

    const token = localStorage.getItem('access_token')

    if (!token) {
      setError('Please login to save flashcard progress.')
      return
    }

    setStudiedCards((previous) => [...previous, currentIndex])

    try {
      const response = await fetch(
        'http://127.0.0.1:8000/progress/flashcard-studied',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to save flashcard progress.')
      }
    } catch (err) {
      setStudiedCards((previous) =>
        previous.filter((index) => index !== currentIndex)
      )

      setError(
        err instanceof Error ? err.message : 'Unable to save progress.'
      )
    }
  }

  const currentCard = flashcards[currentIndex]

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-bold text-slate-900">
          AI Flashcards
        </h1>

        <p className="mt-2 text-slate-500">
          Learn important concepts with AI-generated flashcards.
        </p>

        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800">
            Upload Study Material
          </h2>

          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={(event) => {
              setFile(event.target.files?.[0] || null)
              setError('')
            }}
            className="mt-4 block w-full rounded-lg border border-slate-200 p-3 text-sm"
          />

          {file && (
            <p className="mt-2 text-sm text-slate-500">
              Selected: {file.name}
            </p>
          )}

          <button
            onClick={generateFlashcards}
            disabled={loading}
            className="mt-5 rounded-lg bg-indigo-600 px-6 py-3 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Generating...' : 'Generate Flashcards'}
          </button>

          {error && (
            <p className="mt-4 text-sm text-red-600">{error}</p>
          )}
        </div>

        {currentCard && (
          <div className="mt-8">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                Study Cards
              </h2>

              <span className="text-sm font-medium text-slate-500">
                Card {currentIndex + 1} of {flashcards.length}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCardFlip}
              className="flex min-h-72 w-full flex-col items-center justify-center rounded-2xl border border-indigo-200 bg-white p-8 text-center shadow-sm transition hover:border-indigo-400"
            >
              <span className="mb-6 rounded-full bg-indigo-100 px-4 py-2 text-sm font-medium text-indigo-700">
                {showAnswer ? 'Answer' : 'Question'}
              </span>

              <p className="text-xl font-semibold text-slate-800">
                {showAnswer ? currentCard.answer : currentCard.question}
              </p>

              <span className="mt-8 text-sm text-indigo-600">
                Click to {showAnswer ? 'view question' : 'reveal answer'}
              </span>
            </button>

            <div className="mt-5 flex items-center justify-between">
              <button
                onClick={() => {
                  setCurrentIndex((previous) => previous - 1)
                  setShowAnswer(false)
                }}
                disabled={currentIndex === 0}
                className="rounded-lg border border-slate-300 px-5 py-2 font-medium text-slate-700 disabled:opacity-40"
              >
                Previous
              </button>

              <button
                onClick={() => {
                  setCurrentIndex((previous) => previous + 1)
                  setShowAnswer(false)
                }}
                disabled={currentIndex === flashcards.length - 1}
                className="rounded-lg bg-indigo-600 px-5 py-2 font-medium text-white disabled:opacity-40"
              >
                Next
              </button>
            </div>

            <p className="mt-4 text-center text-sm text-slate-500">
              Studied {studiedCards.length} of {flashcards.length} cards.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default Flashcards
