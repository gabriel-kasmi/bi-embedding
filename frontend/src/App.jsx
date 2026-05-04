import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, Navigate } from "react-router-dom";
import AuthService from "./AuthService";
import MetabaseSignedEmbeddingDashboard from "./MetabaseSignedEmbeddingDashboard";
import MetabaseSignedEmbeddingQuestion from "./MetabaseSignedEmbeddingQuestion";
import "./App.css";
import logo from "./logo.png";

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await AuthService.login(email, password);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <img className="auth-logo" src={logo} alt="Logo" />
        <h1>BI Embedding</h1>
        <form onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit">Login</button>
        </form>
        <p>
          Don't have an account? <Link to="/register">Register</Link>
        </p>
      </div>
    </div>
  );
}

function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await AuthService.register(email, password);
      setSuccess(true);
    } catch (err) {
      setError(err.message);
    }
  };

  if (success) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h1>Registration Successful</h1>
          <p>You can now <Link to="/login">login</Link> with your credentials.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <img className="auth-logo" src={logo} alt="Logo" />
        <h1>Register</h1>
        <form onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit">Register</button>
        </form>
        <p>
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}

function Home() {
  const user = AuthService.getCurrentUser();
  return (
    <div className="home-container">
      <div className="home-header">
        <img className="home-logo" src={logo} alt="Logo" />
        <div className="home-right">
          <h1>BI Embedding</h1>
          <p>Welcome, {user?.email}</p>
          <button className="logout-button" onClick={AuthService.logout}>
            Logout
          </button>
        </div>
      </div>
      <div className="home-actions">
        <Link to="/metabase_signed_embedding_dashboard" className="nav-button-link">
          <button>Metabase Signed Embedding Dashboard</button>
        </Link>
        <Link to="/metabase_signed_embedding_question" className="nav-button-link">
          <button>Metabase Signed Embedding Question</button>
        </Link>
      </div>
    </div>
  );
}

function PageWrapper({ children }) {
  const navigate = useNavigate();
  return (
    <div className="page-wrapper">
      {children}
      <button className="go-back-button" onClick={() => navigate("/")}>Go Back</button>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const [ready, setReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    AuthService.fetchCurrentUser().then((user) => {
      setAuthenticated(!!user);
      setReady(true);
    });
  }, []);

  if (!ready) {
    return <div>Loading...</div>;
  }

  if (!authenticated) {
    return <Navigate to="/login" />;
  }

  return children;
}

function App() {
  return (
    <div className="App">
      <Router>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            }
          />
          <Route
            path="/metabase_signed_embedding_dashboard"
            element={
              <ProtectedRoute>
                <PageWrapper>
                  <MetabaseSignedEmbeddingDashboard />
                </PageWrapper>
              </ProtectedRoute>
            }
          />
          <Route
            path="/metabase_signed_embedding_question"
            element={
              <ProtectedRoute>
                <PageWrapper>
                  <MetabaseSignedEmbeddingQuestion />
                </PageWrapper>
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </div>
  );
}

export default App;
