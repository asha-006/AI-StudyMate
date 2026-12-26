
import { useState } from 'react'

type Question = {
  question: string
  options: {
    A: string
    B: string
    C: string
    D: string
  }
  correct_answer: string
  explanation: string
}

function Quizzes() {
  const [file, setFile] = useState<File | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [showResults, setShowResults] = useState(false)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const generateQuiz = async () => {
    if (!file) {
      setError('Please select a PDF file.')
      return
    }

    const token = localStorage.getItem('access_token')

    if (!token) {
      setError('Please login to generate a quiz.')
      return
    }

    setLoading(true)
    setError('')
    setQuestions([])
    setAnswers({})
    setShowResults(false)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await fetch('http://127.0.0.1:8000/quiz', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to generate quiz.')
      }

      setQuestions(data.questions)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Something went wrong.'
      )
    } finally {
      setLoading(false)
    }
  }

  const score = questions.filter(
    (question, index) =>
      answers[index] === question.correct_answer
  ).length

  const submitQuiz = async () => {
    const token = localStorage.getItem('access_token')

    if (!token) {
      setError('Please login to save quiz progress.')
      return
    }

    setSaving(true)
    setError('')

    try {
      const response = await fetch(
        'http://127.0.0.1:8000/progress/quiz-completion',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            score: score,
            total: questions.length,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to save quiz progress.')
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? `Quiz completed, but progress could not be saved: ${err.message}`
          : 'Quiz completed, but progress could not be saved.'
      )
    } finally {
      setShowResults(true)
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-bold text-slate-900">
          AI Quiz Generator
        </h1>
        <p className="mt-2 text-slate-500">
          Generate multiple-choice questions from your study PDF.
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
            onClick={generateQuiz}
            disabled={loading}
            className="mt-5 rounded-lg bg-indigo-600 px-6 py-3 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Generating Quiz...' : 'Generate Quiz'}
          </button>

          {error && (
            <p className="mt-4 text-sm text-red-600">{error}</p>
          )}
        </div>

        {questions.length > 0 && (
          <div className="mt-8 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900">
                Your Quiz
              </h2>
              <span className="rounded-full bg-indigo-100 px-4 py-2 text-sm font-medium text-indigo-700">
                {questions.length} Questions
              </span>
            </div>

            {questions.map((question, index) => (
              <div
                key={index}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <h3 className="font-semibold text-slate-800">
                  {index + 1}. {question.question}
                </h3>

                <div className="mt-4 space-y-3">
                  {Object.entries(question.options).map(
                    ([key, value]) => (
                      <label
                        key={key}
                        className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${
                          showResults && key === question.correct_answer
                            ? 'border-green-500 bg-green-50'
                            : showResults && answers[index] === key
                              ? 'border-red-500 bg-red-50'
                              : answers[index] === key
                                ? 'border-indigo-500 bg-indigo-50'
                                : 'border-slate-200'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`question-${index}`}
                          value={key}
                          checked={answers[index] === key}
                          disabled={showResults}
                          onChange={() =>
                            setAnswers((previous) => ({
                              ...previous,
                              [index]: key,
                            }))
                          }
                        />
                        <span className="font-medium">{key}.</span>
                        <span>{value}</span>
                      </label>
                    )
                  )}
                </div>

                {showResults && (
                  <div className="mt-4 rounded-lg bg-slate-50 p-4 text-sm">
                    <p className="font-semibold text-green-700">
                      Correct Answer: {question.correct_answer}
                    </p>
                    <p className="mt-2 text-slate-600">
                      {question.explanation}
                    </p>
                  </div>
                )}
              </div>
            ))}

            {!showResults ? (
              <button
                onClick={submitQuiz}
                disabled={
                  Object.keys(answers).length !== questions.length || saving
                }
                className="rounded-lg bg-green-600 px-6 py-3 font-medium text-white hover:bg-green-700 disabled:opacity-50"
              >
                {saving ? 'Saving Progress...' : 'Submit Quiz'}
              </button>
            ) : (
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-6">
                <h2 className="text-xl font-bold text-indigo-900">
                  Quiz Completed!
                </h2>
                <p className="mt-2 text-lg text-indigo-800">
                  Your Score: {score} / {questions.length}
                </p>
                <button
                  onClick={() => {
                    setQuestions([])
                    setAnswers({})
                    setShowResults(false)
                    setFile(null)
                    setError('')
                  }}
                  className="mt-4 rounded-lg bg-indigo-600 px-5 py-2 text-white hover:bg-indigo-700"
                >
                  Try Another Quiz
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default Quizzes
