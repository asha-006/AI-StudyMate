
import { useEffect, useState } from "react";

type Activity = {
  activity_type: string;
  description: string;
  score: number | null;
  total: number | null;
  created_at: string;
};

type DashboardData = {
  total_uploads: number;
  total_questions: number;
  completed_quizzes: number;
  average_score: number;
  flashcard_sets_generated: number;
  recent_activities: Activity[];
};

type DashboardProps = {
  onNavigate: (page: string) => void;
};

function Dashboard({ onNavigate }: DashboardProps) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = async () => {
    try {
      const token = localStorage.getItem("access_token");

      if (!token) {
        setError("Please login to view your dashboard.");
        setData(null);
        return;
      }

      const response = await fetch("http://127.0.0.1:8000/progress", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401 || response.status === 403) {
        throw new Error("Session expired. Please login again.");
      }

      if (!response.ok) {
        throw new Error("Unable to load dashboard data.");
      }

      const result = await response.json();
      setData(result);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load dashboard. Please check backend server."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const stats = [
    {
      title: "Documents Uploaded",
      value: data?.total_uploads ?? 0,
      icon: "📚",
      color: "bg-blue-100",
    },
    {
      title: "Questions Asked",
      value: data?.total_questions ?? 0,
      icon: "💬",
      color: "bg-purple-100",
    },
    {
      title: "Quizzes Completed",
      value: data?.completed_quizzes ?? 0,
      icon: "📝",
      color: "bg-pink-100",
    },
    {
      title: "Average Quiz Score",
      value: `${data?.average_score ?? 0}%`,
      icon: "📊",
      color: "bg-green-100",
    },
  ];

  const quickActions = [
    {
      title: "Upload Documents",
      desc: "Add your study PDFs",
      icon: "📄",
      page: "My Documents",
    },
    {
      title: "Ask AI",
      desc: "Get answers from your PDFs",
      icon: "🤖",
      page: "Ask AI",
    },
    {
      title: "Create Flashcards",
      desc: "Revise important concepts",
      icon: "🧠",
      page: "Flashcards",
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

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Welcome back! 👋
          </h1>
          <p className="mt-2 text-slate-500">
            Continue your learning journey with AI StudyMate.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600">
          ✨ AI Learning Assistant
        </div>
      </div>

      <div className="mb-8 flex justify-end">
        <button
          onClick={() => {
            setLoading(true);
            fetchDashboard();
          }}
          className="rounded-lg bg-purple-600 px-5 py-2.5 font-medium text-white hover:bg-purple-700"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-600">
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-8 text-center text-gray-500">
          Loading dashboard...
        </p>
      ) : (
        <>
          <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {stats.map((stat) => (
              <div
                key={stat.title}
                className="rounded-xl border border-slate-100 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">{stat.title}</p>
                    <h2 className="mt-3 text-3xl font-bold text-slate-900">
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

          <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <h2 className="mb-5 text-xl font-bold text-slate-900">
              Quick Actions
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {quickActions.map((item) => (
                <button
                  key={item.title}
                  onClick={() => onNavigate(item.page)}
                  className="flex items-center gap-3 rounded-xl border border-slate-100 p-4 text-left transition hover:border-purple-300 hover:bg-purple-50"
                >
                  <span className="text-2xl">{item.icon}</span>
                  <div>
                    <p className="font-semibold text-slate-800">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {item.desc}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <h2 className="mb-5 text-xl font-bold text-slate-900">
              Recent Activity
            </h2>

            {!data?.recent_activities?.length ? (
              <div className="py-10 text-center">
                <p className="text-3xl">📂</p>
                <p className="mt-3 font-medium text-slate-700">
                  No activity yet
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Upload your first PDF to get started.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {data.recent_activities.map((activity, index) => (
                  <div
                    key={`${activity.created_at}-${index}`}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 last:border-0"
                  >
                    <div>
                      <p className="font-medium text-slate-800">
                        {formatActivity(activity.activity_type)}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {activity.description}
                      </p>

                      {activity.score !== null && activity.total !== null && (
                        <p className="mt-1 text-sm font-medium text-purple-600">
                          Score: {activity.score}/{activity.total}
                        </p>
                      )}
                    </div>

                    <p className="text-xs text-slate-400">
                      {new Date(activity.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default Dashboard;
