import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { useAuth } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import BugList from './pages/BugList.jsx';
import BugDetail from './pages/BugDetail.jsx';
import CreateBug from './pages/CreateBug.jsx';
import ModuleRisk from './pages/ModuleRisk.jsx';
import DeveloperStats from './pages/DeveloperStats.jsx';

export default function App() {
  const { user } = useAuth();

  return (
    <div className="app">
      {user && <Navbar />}
      <main className="container">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/bugs" element={<ProtectedRoute><BugList /></ProtectedRoute>} />
          <Route path="/bugs/new" element={<ProtectedRoute><CreateBug /></ProtectedRoute>} />
          <Route path="/bugs/:id" element={<ProtectedRoute><BugDetail /></ProtectedRoute>} />
          <Route path="/risk" element={<ProtectedRoute><ModuleRisk /></ProtectedRoute>} />
          <Route path="/developers" element={<ProtectedRoute><DeveloperStats /></ProtectedRoute>} />
        </Routes>
      </main>
    </div>
  );
}
