
type User = {
  id: number;
  full_name: string;
  email: string;
};

type ProfileProps = {
  user: User;
  onLogout: () => void;
};

function Profile({ user, onLogout }: ProfileProps) {
  const displayName = user.full_name?.trim() || "Student";
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-2 text-3xl font-bold text-slate-800">
          My Profile
        </h1>

        <p className="mb-8 text-slate-500">
          View your AI StudyMate account details.
        </p>

        <div className="rounded-2xl bg-white p-8 shadow-sm">
          <div className="mb-8 flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-2xl font-bold text-indigo-600">
              {initial}
            </div>

            <div>
              <h2 className="text-xl font-semibold text-slate-800">
                {displayName}
              </h2>
              <p className="text-sm text-slate-500">
                AI StudyMate Student
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <div className="border-b border-slate-100 pb-4">
              <p className="text-sm text-slate-500">Full Name</p>
              <p className="mt-1 font-medium text-slate-800">
                {displayName}
              </p>
            </div>

            <div className="border-b border-slate-100 pb-4">
              <p className="text-sm text-slate-500">Email Address</p>
              <p className="mt-1 font-medium text-slate-800">
                {user.email}
              </p>
            </div>

            <div className="border-b border-slate-100 pb-4">
              <p className="text-sm text-slate-500">User ID</p>
              <p className="mt-1 font-medium text-slate-800">
                {user.id}
              </p>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="mt-8 rounded-lg bg-red-600 px-6 py-3 font-semibold text-white hover:bg-red-700"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}

export default Profile;
