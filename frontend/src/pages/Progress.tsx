
import { useEffect, useState } from "react";

type Activity = {
  activity_type: string;
  description: string;
  score: number | null;
  total: number | null;
  created_at: string;
};

type ProgressData = {
  success: boolean;
  total_uploads: number;
  total_questions: number;
  completed_quizzes: number;
  average_score: number;
  flashcard_sets_generated: number;
  flashcards_studied: number;
  recent_activities: Activity[];
};

function Progress() {
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchProgress = async () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      setError("Please login to view your learning progress.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("http://127.0.0.1:8000/progress", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load progress.");
      }

      setProgress(data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load progress. Please check backend server."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProgress();
  }, []);

  const stats = [
    {
      title: "PDFs Uploaded",
      value: progress?.total_uploads ?? 0,
      icon: "📚",
      color: "bg-blue-100",
    },
    {
      title: "Questions Asked",
      value: progress?.total_questions ?? 0,
      icon: "💬",
      color: "bg-purple-100",
    },
    {
      title: "Quizzes Completed",
      value: progress?.completed_quizzes ?? 0,
      icon: "📝",
      color: "bg-pink-100",
    },
    {
      title: "Flashcards Studied",
      value: progress?.flashcards_studied ?? 0,
      icon: "🧠",
      color: "bg-green-100",
    },
  ];

  const formatActivity = (type: string) => {
    const labels: Record<string, string> = {
      upload: "PDF Uploaded",
      question: "Question Asked",
      summary: "Summary Generated",
      quiz_generated: "Quiz Generated",
      quiz_completed: "Quiz Completed",
      flashcards_generated: "Flashcards Generated",
      flashcard_studied: "Flashcard Studied",
    };

    return labels[type] || type;
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-500">
        Loading your learning progress...
      </div>
    );
  }

  return (
    <div className="space-y-8 p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">
            My Progress
          </h1>
          <p className="mt-2 text-gray-500">
            Track your learning activities and achievements.
          </p>
        </div>

        <button
          onClick={() => {
            setLoading(true);
            fetchProgress();
          }}
          className="rounded-lg bg-purple-600 px-5 py-2.5 font-medium text-white hover:bg-purple-700"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-red-600">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => (
          <div
            key={stat.title}
            className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{stat.title}</p>
                <h2 className="mt-3 text-3xl font-bold text-gray-800">
                  {stat.value}
                </h2>
              </div>

              <div className={`rounded-xl p-4 text-2xl ${stat.color}`}>
                {stat.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="mb-5 text-xl font-semibold text-gray-800">
          Recent Learning Activity
        </h2>

        {!progress?.recent_activities.length ? (
          <p className="py-8 text-center text-gray-500">
            No learning activities yet. Start learning to track your progress!
          </p>
        ) : (
          <div className="space-y-4">
            {progress.recent_activities.map((activity, index) => (
              <div
                key={`${activity.created_at}-${index}`}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4 last:border-0"
              >
                <div>
                  <p className="font-medium text-gray-800">
                    {formatActivity(activity.activity_type)}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    {activity.description}
                  </p>

                  {activity.score !== null && activity.total !== null && (
                    <p className="mt-1 text-sm font-medium text-purple-600">
                      Score: {activity.score}/{activity.total}
                    </p>
                  )}
                </div>

                <p className="text-xs text-gray-400">
                  {new Date(activity.created_at).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Progress;
