import { BrowserRouter, Routes, Route, NavLink, useLocation, Navigate } from 'react-router-dom'
import { LogIn, LogOut } from 'lucide-react'
import Dashboard       from './pages/Dashboard'
import NewDonor        from './pages/NewDonor.jsx'
import MatchResult     from './pages/MatchResult.jsx'
import LoginPage       from './pages/LoginPage.jsx'
import DriverDashboard from './pages/DriverDashboard.jsx'
import { AuthProvider, useAuth } from './contexts/AuthContext'

const NAV_LINKS = [
  { to: '/',          label: 'Dashboard' },
  { to: '/new-donor', label: 'Register Donor' },
]

function Navbar() {
  const { user, logout } = useAuth()
  
  // Do not render full navbar if user is a DRIVER (they get a custom dash header)
  if (user?.role === 'DRIVER') {
    return null;
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between
                    px-6 py-3 bg-gray-900/80 backdrop-blur border-b border-gray-700/50">
      <span className="flex items-center gap-2 font-bold text-lg tracking-tight">
        <span className="text-2xl">❤️</span>
        <span className="text-white">Life<span className="text-brand-400">Graph</span></span>
      </span>

      <div className="flex items-center gap-1">
        {user && NAV_LINKS.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              `px-4 py-1.5 rounded-lg text-sm font-medium transition-colors duration-150
               ${isActive
                 ? 'bg-brand-500 text-white'
                 : 'text-gray-400 hover:text-white hover:bg-gray-700/50'}`
            }
          >
            {label}
          </NavLink>
        ))}

        {user && <div className="w-px h-5 bg-gray-700/60 mx-2" />}

        {!user ? (
          <NavLink
            to="/login"
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-semibold transition-all duration-200
               ${isActive
                 ? 'bg-cyan-500 text-black shadow-[0_0_15px_rgba(34,211,238,0.25)]'
                 : 'border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 hover:border-cyan-400/50 hover:shadow-[0_0_10px_rgba(34,211,238,0.1)]'}`
            }
          >
            <LogIn className="h-3.5 w-3.5" />
            Login / Sign Up
          </NavLink>
        ) : (
          <button
            onClick={logout}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-semibold transition-all duration-200 text-gray-400 hover:text-red-400 hover:bg-gray-800"
          >
            <LogOut className="h-3.5 w-3.5" />
            {user.name.split(' ')[0]} (Logout)
          </button>
        )}
      </div>
    </nav>
  )
}

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth()
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // If they are a driver trying to access a hospital route, send to /driver
    if (user.role === 'DRIVER') return <Navigate to="/driver" replace />
    // Otherwise, generic fallback
    return <Navigate to="/" replace />
  }
  return children
}

function AppLayout() {
  const location = useLocation()
  const hideNavbar = location.pathname === '/login'

  return (
    <>
      {!hideNavbar && <Navbar />}
      <main className={hideNavbar ? '' : 'pt-16 min-h-screen'}>
        <Routes>
          <Route path="/"              
                 element={<ProtectedRoute allowedRoles={['HOSPITAL_STAFF']}><Dashboard /></ProtectedRoute>} />
          
          <Route path="/driver"
                 element={<ProtectedRoute allowedRoles={['DRIVER']}><DriverDashboard /></ProtectedRoute>} />

          <Route path="/new-donor"     
                 element={<ProtectedRoute allowedRoles={['HOSPITAL_STAFF']}><NewDonor /></ProtectedRoute>} />
                 
          <Route path="/match/:organId" 
                 element={<ProtectedRoute allowedRoles={['HOSPITAL_STAFF']}><MatchResult /></ProtectedRoute>} />
                 
          <Route path="/login"         element={<LoginPage />} />
        </Routes>
      </main>
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppLayout />
      </BrowserRouter>
    </AuthProvider>
  )
}
