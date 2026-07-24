import { Navigate, Routes, Route } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import BugsPage from "./pages/BugsPage";
import BugDetailsPage from "./pages/BugDetailsPage";
import CreateBugPage from "./pages/CreateBugPage";
import EditBugPage from "./pages/EditBugPage";
import ModulesPage from "./pages/ModulesPage";
import UsersPage from "./pages/UsersPage";
import NotFoundPage from "./pages/NotFoundPage";

function App() {
    return (
        <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route element={<ProtectedRoute />}>
                <Route path="/" element={<AppLayout />}>
                    <Route path="dashboard" element={<DashboardPage />} />
                    <Route path="bugs" element={<BugsPage />} />
                    <Route path="bugs/new" element={<CreateBugPage />} />
                    <Route path="bugs/:id/edit" element={<EditBugPage />} />
                    <Route path="bugs/:id" element={<BugDetailsPage />} />
                    <Route path="modules" element={<ModulesPage />} />
                    <Route path="users" element={<UsersPage />} />
                </Route>
            </Route>

            <Route path="*" element={<NotFoundPage />} />
        </Routes>
    );
}

export default App;