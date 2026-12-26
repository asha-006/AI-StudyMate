
import { useState, type FormEvent } from 'react'

type Source = {
  filename: string
  page_number: number
}

type Message = {
  role: 'user' | 'assistant'
  content: string
  sources?: Source[]
}

function AskAI() {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()

    const userQuestion = question.trim()

    if (!userQuestion || loading) return

    const token = localStorage.getItem('access_token')

    if (!token) {
      setError('Please login to use AI Assistant.')
      return
    }

    setMessages(previous => [
      ...previous,
      { role: 'user', content: userQuestion },
    ])

    setQuestion('')
    setLoading(true)
    setError('')

    try {
      const response = await fetch('http://127.0.0.1:8000/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          question: userQuestion,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to get AI response.')
      }

      setMessages(previous => [
        ...previous,
        {
          role: 'assistant',
          content: data.answer,
          sources: data.sources,
        },
      ])
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Unable to connect to AI StudyMate.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">
          Ask AI Assistant ✨
        </h1>
        <p className="mt-2 text-slate-500">
          Ask questions and understand your study materials easily.
        </p>
      </div>

      <div className="flex flex-1 flex-col rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-100 p-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-xl">
            ✨
          </div>
          <div>
            <h2 className="font-semibold text-slate-800">
              StudyMate AI
            </h2>
            <p className="text-xs text-green-600">
              AI Learning Assistant
            </p>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {messages.length === 0 && (
            <div className="flex min-h-96 flex-col items-center justify-center text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-indigo-50 text-4xl">
                💬
              </div>

              <h3 className="mt-5 text-xl font-bold text-slate-800">
                What would you like to learn today?
              </h3>

              <p className="mt-2 max-w-md text-sm text-slate-500">
                Ask questions based on your uploaded study PDFs.
                StudyMate AI will help you understand difficult concepts.
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {[
                  'What is Artificial Intelligence?',
                  'Explain Machine Learning',
                  'Summarize my notes',
                ].map(item => (
                  <button
                    key={item}
                    onClick={() => setQuestion(item)}
                    className="rounded-full border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:border-indigo-300 hover:bg-indigo-50"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${
                message.role === 'user'
                  ? 'justify-end'
                  : 'justify-start'
              }`}
            >
              <div
                className={`max-w-2xl rounded-2xl px-5 py-4 ${
                  message.role === 'user'
                    ? 'rounded-br-sm bg-indigo-600 text-white'
                    : 'rounded-bl-sm border border-slate-200 bg-slate-50 text-slate-800'
                }`}
              >
                <p className="whitespace-pre-wrap text-sm leading-7">
                  {message.content}
                </p>

                {message.sources && message.sources.length > 0 && (
                  <div className="mt-4 border-t border-slate-200 pt-3">
                    <p className="mb-2 text-xs font-semibold text-indigo-700">
                      📚 PDF Sources
                    </p>

                    {message.sources.map((source, sourceIndex) => (
                      <div
                        key={sourceIndex}
                        className="mb-2 rounded-lg bg-indigo-50 p-3 text-xs text-slate-700"
                      >
                        <p className="font-medium">
                          {source.filename}
                        </p>
                        <p className="mt-1 text-indigo-600">
                          Page {source.page_number}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-xl bg-indigo-50 px-5 py-3 text-sm text-indigo-700">
                ✨ StudyMate AI is thinking...
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">
              {error}
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-100 p-5"
        >
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2">
            <input
              type="text"
              value={question}
              onChange={event => setQuestion(event.target.value)}
              placeholder="Ask anything about your study materials..."
              disabled={loading}
              className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-slate-800 outline-none"
            />

            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Thinking...' : 'Send ↑'}
            </button>
          </div>

          <p className="mt-3 text-center text-xs text-slate-400">
            Answers are generated using your indexed study documents.
          </p>
        </form>
      </div>
    </div>
  )
}

export default AskAI
