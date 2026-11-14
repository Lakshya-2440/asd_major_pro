import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import Placeholder from './components/Placeholder'
import AppLayout from './layouts/AppLayout'

import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import AnimalLookup from './pages/AnimalLookup'
import CaptureScreen from './pages/CaptureScreen'
import LandmarkAdjustment from './pages/LandmarkAdjustment'
import EvaluationReview from './pages/EvaluationReview'
import EvaluationHistory from './pages/EvaluationHistory'
import Profile from './pages/Profile'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/animals/new" element={<AnimalLookup />} />
          <Route path="/evaluations" element={<EvaluationHistory />} />
          <Route path="/evaluations/capture" element={<CaptureScreen />} />
          <Route
            path="/evaluations/preview"
            element={<Placeholder title="Photo Preview" />}
          />
          <Route path="/evaluations/:id/adjust" element={<LandmarkAdjustment />} />
          <Route path="/evaluations/:id/review" element={<EvaluationReview />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}