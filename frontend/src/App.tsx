
import { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Documents from "./pages/Documents";
import AskAI from "./pages/AskAI";
import Summaries from "./pages/Summaries";
import Quizzes from "./pages/Quizzes";
import Flashcards from "./pages/Flashcards";
import Progress from "./pages/Progress";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Profile from "./pages/Profile";

export type User = {
  id: number;
  full_name: string;
  email: string;
};

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activePage, setActivePage] = useState("Dashboard");
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const verifySession = async () => {
      const token = localStorage.getItem("access_token");

      if (!token) {
        localStorage.removeItem("user");
        setCheckingAuth(false);
        return;
      }

      try {
        const response = await fetch("http://127.0.0.1:8000/auth/me", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("Session expired.");
        }

        const userData: User = await response.json();

        if (
          !userData.id ||
          !userData.full_name ||
          !userData.email
        ) {
          throw new Error("Invalid user data.");
        }

        setUser(userData);
        localStorage.setItem("user", JSON.stringify(userData));
      } catch {
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");
        setUser(null);
        setActivePage("Login");
      } finally {
        setCheckingAuth(false);
      }
    };

    verifySession();
  }, []);

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    setActivePage("Dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    setUser(null);
    setActivePage("Login");
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-lg font-medium text-indigo-600">
          Checking your session...
        </p>
      </div>
    );
  }

  if (!user) {
    if (activePage === "Signup") {
      return (
        <Signup
          onSignup={() => setActivePage("Login")}
          onNavigate={setActivePage}
        />
      );
    }

    return (
      <Login
        onLogin={handleLogin}
        onNavigate={setActivePage}
      />
    );
  }

  const renderPage = () => {
    switch (activePage) {
      case "Dashboard":
        return <Dashboard onNavigate={setActivePage} />;
      case "My Documents":
        return <Documents />;
      case "Ask AI":
        return <AskAI />;
      case "Summaries":
        return <Summaries />;
      case "Quizzes":
        return <Quizzes />;
      case "Flashcards":
        return <Flashcards />;
      case "My Progress":
        return <Progress />;
      case "Profile":
        return <Profile user={user} onLogout={handleLogout} />;
      default:
        return <Dashboard onNavigate={setActivePage} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        user={user}
        onLogout={handleLogout}
      />

      <main className="min-w-0 flex-1">
        {renderPage()}
      </main>
    </div>
  );
}

export default App;
