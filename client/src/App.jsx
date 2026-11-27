import { useEffect, useState } from "react";
import { ShieldAlert, Lock } from "lucide-react";
import "./App.css";
import { apiRequest } from "./api/client";
import LandingPage from "./components/LandingPage";
import StudentAuthPage from "./components/StudentAuthPage";
import AdminAuthPage from "./components/AdminAuthPage";
import StudentDashboard from "./components/StudentDashboard";
import AdminDashboard from "./components/AdminDashboard";

const THEME_KEY = "campushire_theme";

function App() {
  const [pathname, setPathname] = useState(
    () => window.location.pathname || "/"
  );
  const [theme, setTheme] = useState(
    () => localStorage.getItem(THEME_KEY) || "light"
  );
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const navigate = (nextPath) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, "", nextPath);
    }
    setPathname(nextPath);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname || "/");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    let cancelled = false;

    apiRequest("/api/auth/me")
      .then((data) => {
        if (!cancelled && data.user) {
          setUser(data.user);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setAuthLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleAuthSuccess = (authenticatedUser, targetPath) => {
    setUser(authenticatedUser);
    navigate(targetPath);
  };

  const handleLogout = async () => {
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
    } catch {
      // Clear local session state even if network request fails
    }
    setUser(null);
    navigate("/");
  };

  const renderLoadingScreen = () => (
    <div className="guard-screen">
      <div className="guard-card">
        <div className="guard-spinner" aria-hidden="true" />
        <h2>Verifying CampusHire session...</h2>
        <p>Checking your authentication status securely.</p>
      </div>
    </div>
  );

  const renderAccessBlocked = ({ code, title, message, actionLabel, actionPath }) => (
    <div className="guard-screen">
      <div className="guard-card">
        <div className="guard-icon">
          {code === 403 ? <ShieldAlert size={28} /> : <Lock size={28} />}
        </div>
        <span className="eyebrow">HTTP {code}</span>
        <h1>{title}</h1>
        <p>{message}</p>
        <div className="guard-actions">
          <button
            type="button"
            className="primary-btn"
            onClick={() => navigate(actionPath)}
          >
            {actionLabel}
          </button>
          <button
            type="button"
            className="secondary-btn"
            onClick={() => navigate("/")}
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );

  // Student Protected Routes
  if (pathname.startsWith("/student/dashboard")) {
    if (authLoading) return renderLoadingScreen();
    if (!user) {
      return (
        <StudentAuthPage
          mode="login"
          onNavigate={navigate}
          onAuthSuccess={handleAuthSuccess}
        />
      );
    }
    if (user.role !== "student") {
      return renderAccessBlocked({
        code: 403,
        title: "Student Portal Access Only",
        message:
          "You are currently signed in as an Administrator. Open the Admin Dashboard to manage placement drives.",
        actionLabel: "Go to Admin Dashboard",
        actionPath: "/admin/dashboard",
      });
    }
    return (
      <StudentDashboard
        user={user}
        onUserUpdate={setUser}
        onNavigate={navigate}
        onLogout={handleLogout}
        theme={theme}
        onThemeChange={setTheme}
      />
    );
  }

  // Admin Protected Routes
  if (pathname.startsWith("/admin/dashboard")) {
    if (authLoading) return renderLoadingScreen();
    if (!user) {
      return (
        <AdminAuthPage
          onNavigate={navigate}
          onAuthSuccess={handleAuthSuccess}
        />
      );
    }
    if (user.role !== "admin") {
      return renderAccessBlocked({
        code: 403,
        title: "403 Forbidden — Admin Access Required",
        message:
          "Student accounts are not permitted to access the Placement Cell Admin Dashboard.",
        actionLabel: "Go to Student Dashboard",
        actionPath: "/student/dashboard",
      });
    }
    return (
      <AdminDashboard
        user={user}
        onUserUpdate={setUser}
        onNavigate={navigate}
        onLogout={handleLogout}
        theme={theme}
        onThemeChange={setTheme}
      />
    );
  }

  // Student Login / Registration Portal
  if (pathname === "/student/login" || pathname === "/login/student") {
    if (authLoading) return renderLoadingScreen();
    if (user?.role === "student") {
      return (
        <StudentDashboard
          user={user}
          onUserUpdate={setUser}
          onNavigate={navigate}
          onLogout={handleLogout}
          theme={theme}
          onThemeChange={setTheme}
        />
      );
    }
    return (
      <StudentAuthPage
        mode="login"
        onNavigate={navigate}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  if (pathname === "/student/register" || pathname === "/register/student") {
    if (authLoading) return renderLoadingScreen();
    if (user?.role === "student") {
      return (
        <StudentDashboard
          user={user}
          onUserUpdate={setUser}
          onNavigate={navigate}
          onLogout={handleLogout}
          theme={theme}
          onThemeChange={setTheme}
        />
      );
    }
    return (
      <StudentAuthPage
        mode="register"
        onNavigate={navigate}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  // Separate Admin Login Portal
  if (pathname === "/admin/login" || pathname === "/login/admin") {
    if (authLoading) return renderLoadingScreen();
    if (user?.role === "admin") {
      return (
        <AdminDashboard
          user={user}
          onUserUpdate={setUser}
          onNavigate={navigate}
          onLogout={handleLogout}
          theme={theme}
          onThemeChange={setTheme}
        />
      );
    }
    return (
      <AdminAuthPage
        onNavigate={navigate}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  // Public CampusHire Landing Page (accessible without login)
  return (
    <LandingPage
      user={user}
      onNavigate={navigate}
      onLogout={handleLogout}
      theme={theme}
      onThemeChange={setTheme}
    />
  );
}

export default App;
