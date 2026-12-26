
import { useState } from "react";

export default function Summaries() {
  const [file, setFile] = useState<File | null>(null);
  const [summary, setSummary] = useState("");
  const [filename, setFilename] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGenerateSummary = async () => {
    if (!file) {
      setError("Please select a PDF file.");
      return;
    }

    const token = localStorage.getItem("access_token");

    if (!token) {
      setError("Please login to generate summaries.");
      return;
    }

    setLoading(true);
    setError("");
    setSummary("");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/summarize",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to generate summary.");
      }

      setSummary(data.summary);
      setFilename(data.filename);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800">
            AI Summaries
          </h1>
          <p className="mt-2 text-gray-500">
            Convert your study PDFs into simple and easy-to-understand summaries.
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-gray-800">
              Upload Study PDF
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Select a PDF file to generate an AI summary.
            </p>
          </div>

          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={(e) => {
              setFile(e.target.files?.[0] || null);
              setSummary("");
              setError("");
            }}
            className="block w-full rounded-lg border border-gray-300 p-3 text-sm"
          />

          {file && (
            <p className="mt-3 text-sm text-gray-600">
              Selected: {file.name}
            </p>
          )}

          <button
            onClick={handleGenerateSummary}
            disabled={!file || loading}
            className="mt-5 rounded-lg bg-purple-600 px-6 py-3 font-medium text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Generating Summary..." : "Generate Summary"}
          </button>

          {error && (
            <p className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-600">
              {error}
            </p>
          )}
        </div>

        {summary && (
          <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-8 shadow-sm">
            <div className="mb-5">
              <h2 className="text-xl font-semibold text-gray-800">
                Generated Summary
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Document: {filename}
              </p>
            </div>

            <div className="whitespace-pre-wrap leading-8 text-gray-700">
              {summary}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
