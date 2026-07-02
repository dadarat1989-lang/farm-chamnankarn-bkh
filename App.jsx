import { Routes, Route, Navigate } from 'react-router-dom'
import { getSession } from './lib/supabaseClient'
import Login from './pages/Login.jsx'
import AdminLayout from './components/AdminLayout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import CandidateList from './pages/CandidateList.jsx'
import Reviewers from './pages/Reviewers.jsx'
import Notifications from './pages/Notifications.jsx'
import Settings from './pages/Settings.jsx'
import ReviewerDashboard from './pages/ReviewerDashboard.jsx'

function RequireAdmin({ children }) {
  const session = getSession()
  if (!session || session.role !== 'admin') return <Navigate to="/login" replace />
  return children
}

function RequireReviewer({ children }) {
  const session = getSession()
  if (!session || session.role !== 'reviewer') return <Navigate to="/login" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        path="/reviewer"
        element={
          <RequireReviewer>
            <ReviewerDashboard />
          </RequireReviewer>
        }
      />

      <Route
        path="/"
        element={
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="candidates" element={<CandidateList />} />
        <Route path="reviewers" element={<Reviewers />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
