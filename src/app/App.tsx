import { Navigate, Route, Routes } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { AdminLayout } from '../components/admin/AdminLayout'
import { AdminLogin } from '../pages/AdminLogin'
import { AdminResources } from '../pages/AdminResources'
import { AdminTags } from '../pages/AdminTags'
import { AdminTypes } from '../pages/AdminTypes'
import { NotFoundPage } from '../pages/NotFoundPage'
import { PublicLibrary } from '../pages/PublicLibrary'
import { ResourceForm } from '../pages/ResourceForm'
import { OAuthConsent } from '../pages/OAuthConsent'
function ProtectedAdmin() {
  const { session, authLoading } = useApp()
  if (authLoading) return null
  return session ? <AdminLayout /> : <Navigate to="/admin/login" replace />
}

export default function App() {
  const { session, authLoading } = useApp()
  return <Routes>
    <Route path="/" element={<PublicLibrary />} />
    <Route path="/admin/login" element={authLoading ? null : session ? <Navigate to="/admin/resources" replace /> : <AdminLogin />} />
    <Route path="/admin" element={<ProtectedAdmin />}>
      <Route index element={<Navigate to="resources" replace />} />
      <Route path="resources" element={<AdminResources />} />
      <Route path="resources/new" element={<ResourceForm />} />
      <Route path="resources/:id/edit" element={<ResourceForm />} />
      <Route path="tags" element={<AdminTags />} />
      <Route path="types" element={<AdminTypes />} />
    </Route>
    <Route path="*" element={<NotFoundPage />} />
    <Route path="/oauth/consent" element={<OAuthConsent />} />
  </Routes>
}
