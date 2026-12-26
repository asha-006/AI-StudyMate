
import type { User } from "../App";

type SidebarProps = {
  activePage: string;
  onNavigate: (page: string) => void;
  user: User;
  onLogout: () => void;
};

const navigation = [
  { name: "Dashboard", icon: "🏠" },
  { name: "My Documents", icon: "📚" },
  { name: "Ask AI", icon: "✨" },
  { name: "Summaries", icon: "📝" },
  { name: "Quizzes", icon: "📋" },
  { name: "Flashcards", icon: "🗂️" },
  { name: "My Progress", icon: "📊" },
  { name: "Profile", icon: "👤" },
];

function Sidebar({
  activePage,
  onNavigate,
  user,
  onLogout,
}: SidebarProps) {
  return (
    <aside className="flex min-h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white px-5 py-6">
      <div className="mb-10 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-2xl font-bold text-white">
          S
        </div>

        <div>
          <h1 className="text-xl font-bold text-slate-900">
            StudyMate
          </h1>
          <p className="text-xs text-slate-500">
            AI Learning Companion
          </p>
        </div>
      </div>

      <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
        Workspace
      </p>

      <nav className="flex-1 space-y-2">
        {navigation.map((item) => (
          <button
            key={item.name}
            onClick={() => onNavigate(item.name)}
            className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
              activePage === item.name
                ? "bg-indigo-50 text-indigo-700"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <span className="text-lg">{item.icon}</span>
            {item.name}
          </button>
        ))}
      </nav>

      <div className="mt-6 border-t border-slate-200 pt-5">
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
            {user.full_name.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-800">
              {user.full_name}
            </p>
            <p className="truncate text-xs text-slate-500">
              {user.email}
            </p>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="mt-3 w-full rounded-xl px-4 py-3 text-left text-sm font-medium text-red-600 hover:bg-red-50"
        >
          🚪 Logout
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
