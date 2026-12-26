
import { useState, useEffect, useCallback, type ChangeEvent } from 'react'

type DocumentItem = {
  id: number
  filename: string
  total_pages: number
  total_chunks: number
  stored_chunks: number
  created_at: string
}

type UploadingItem = {
  id: string
  filename: string
  status: 'uploading' | 'error'
  error?: string
}

function Documents() {
  const [documents, setDocuments] = useState<DocumentItem[]>([])
  const [uploadingItems, setUploadingItems] = useState<UploadingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState<number | null>(null)

  const API_URL = 'http://127.0.0.1:8000'

  // Load documents from backend
  const loadDocuments = useCallback(async () => {
    const token = localStorage.getItem('access_token')

    if (!token) {
      setLoading(false)
      return
    }

    try {
      const response = await fetch(`${API_URL}/documents`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Unable to load documents.')
      }

      setDocuments(data.documents || [])
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Unable to load documents.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadDocuments()
  }, [loadDocuments])

  // Upload PDF files
  const handleFileUpload = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''

    const pdfFiles = files.filter(
      file =>
        file.type === 'application/pdf' &&
        file.size <= 15 * 1024 * 1024
    )

    if (pdfFiles.length === 0) {
      alert('Please select a valid PDF file under 15 MB.')
      return
    }

    const token = localStorage.getItem('access_token')

    if (!token) {
      alert('Please login to upload documents.')
      return
    }

    for (const file of pdfFiles) {
      const temporaryId = `${file.name}-${file.lastModified}-${Math.random()}`

      setUploadingItems(previous => [
        ...previous,
        {
          id: temporaryId,
          filename: file.name,
          status: 'uploading'
        }
      ])

      try {
        const formData = new FormData()
        formData.append('file', file)

        const response = await fetch(`${API_URL}/upload`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formData
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.detail || 'PDF upload failed.')
        }

        setUploadingItems(previous =>
          previous.filter(item => item.id !== temporaryId)
        )

        await loadDocuments()

      } catch (error) {
        setUploadingItems(previous =>
          previous.map(item =>
            item.id === temporaryId
              ? {
                  ...item,
                  status: 'error',
                  error:
                    error instanceof Error
                      ? error.message
                      : 'Unable to upload PDF.'
                }
              : item
          )
        )
      }
    }
  }

  // Delete document
  const handleDelete = async (documentId: number) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this document?'
    )

    if (!confirmed) return

    const token = localStorage.getItem('access_token')

    if (!token) {
      alert('Please login again.')
      return
    }

    setDeletingId(documentId)

    try {
      const response = await fetch(
        `${API_URL}/documents/${documentId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Document deletion failed.')
      }

      await loadDocuments()

      alert('Document deleted successfully.')

    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Unable to delete document.'
      )
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">

      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            My Documents
          </h1>

          <p className="mt-2 text-slate-500">
            Upload and manage your study materials in one place.
          </p>
        </div>

        <label className="cursor-pointer rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700">
          + Upload PDF

          <input
            type="file"
            accept=".pdf,application/pdf"
            multiple
            className="hidden"
            onChange={handleFileUpload}
          />
        </label>
      </div>

      {/* Upload Area */}
      <div className="rounded-2xl border-2 border-dashed border-indigo-200 bg-white p-12 text-center">

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-xl font-bold text-indigo-600">
          PDF
        </div>

        <h2 className="mt-5 text-xl font-bold text-slate-800">
          Upload Your Study Materials
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Select PDF files from your computer to add them to your library.
        </p>

        <label className="mt-6 inline-block cursor-pointer rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700">
          Browse Files

          <input
            type="file"
            accept=".pdf,application/pdf"
            multiple
            className="hidden"
            onChange={handleFileUpload}
          />
        </label>

        <p className="mt-3 text-xs text-slate-400">
          PDF format supported · Maximum 15 MB per file
        </p>
      </div>

      {/* Uploaded Documents */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-7">

        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">
            Uploaded Documents
          </h2>

          <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">
            {documents.length} Files
          </span>
        </div>

        {loading ? (
          <p className="py-10 text-center text-slate-500">
            Loading documents...
          </p>
        ) : documents.length === 0 && uploadingItems.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-3xl">📂</p>

            <p className="mt-3 font-medium text-slate-700">
              No documents uploaded yet
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Your uploaded PDFs will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">

            {documents.map(document => (
              <div
                key={document.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-100 p-4"
              >
                <div className="flex min-w-0 items-center gap-3">

                  <div className="rounded-xl bg-red-50 p-3 text-sm font-bold text-red-600">
                    PDF
                  </div>

                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-800">
                      {document.filename}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {document.total_pages} pages · {document.stored_chunks} chunks indexed
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Uploaded: {new Date(document.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">

                  <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                    ✓ Uploaded
                  </span>

                  <button
                    onClick={() => handleDelete(document.id)}
                    disabled={deletingId === document.id}
                    className="rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deletingId === document.id ? 'Deleting...' : 'Delete'}
                  </button>

                </div>
              </div>
            ))}

            {uploadingItems.map(item => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-100 p-4"
              >
                <div>
                  <p className="font-semibold text-slate-800">
                    {item.filename}
                  </p>

                  {item.status === 'uploading' ? (
                    <p className="mt-1 text-xs text-blue-600">
                      Processing PDF...
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-red-600">
                      {item.error}
                    </p>
                  )}
                </div>

                <span className="text-xs font-medium text-blue-600">
                  {item.status === 'uploading' ? 'Uploading...' : 'Failed'}
                </span>
              </div>
            ))}

          </div>
        )}
      </div>
    </div>
  )
}

export default Documents
