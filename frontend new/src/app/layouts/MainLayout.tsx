import { Outlet, Navigate, useLocation, Link } from 'react-router';
import { useAppContext } from '../context/AppContext';
import { ScanLine, LayoutDashboard, LogOut, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { Button } from '../components/ui/Button';

export function MainLayout() {
  const { user, logout, isInitialLoading } = useAppContext();
  const location = useLocation();

  if (isInitialLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!user && location.pathname !== '/login') {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (user && location.pathname === '/login') {
    return <Navigate to="/" replace />;
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Outlet />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm md:px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2 text-slate-900">
            <ScanLine className="h-6 w-6 text-indigo-600" />
            <span className="font-semibold text-lg hidden sm:inline-block">CardScan AI</span>
          </Link>
          
          <nav className="hidden md:flex gap-1">
            <Link to="/">
              <Button variant={location.pathname === '/' ? 'secondary' : 'ghost'} className="gap-2">
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </Button>
            </Link>
            <Link to="/scan">
              <Button variant={location.pathname === '/scan' ? 'secondary' : 'ghost'} className="gap-2 text-indigo-700 hover:text-indigo-800 hover:bg-indigo-50">
                <ScanLine className="h-4 w-4" /> New Scan
              </Button>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-sm font-medium text-slate-900">{user.name}</span>
            <span className="text-xs text-slate-500">{user.email}</span>
          </div>
          <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-800 font-bold overflow-hidden">
            <span>{user.name.slice(0, 1).toUpperCase()}</span>
          </div>
          <Button variant="ghost" size="icon" onClick={logout} title="Log out">
            <LogOut className="h-5 w-5 text-slate-500" />
          </Button>
        </div>
      </header>

      {/* Mobile nav fallback */}
      <div className="md:hidden flex items-center justify-around border-b border-slate-200 bg-white p-2">
         <Link to="/">
            <Button variant={location.pathname === '/' ? 'secondary' : 'ghost'} size="sm" className="gap-2">
              <LayoutDashboard className="h-4 w-4" /> Home
            </Button>
          </Link>
          <Link to="/scan">
            <Button variant={location.pathname === '/scan' ? 'secondary' : 'ghost'} size="sm" className="gap-2 text-indigo-700">
              <ScanLine className="h-4 w-4" /> Scan
            </Button>
          </Link>
      </div>

      <main className="flex-1 overflow-y-auto">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className="container mx-auto max-w-6xl p-4 md:p-6 lg:p-8"
        >
          <Outlet />
        </motion.div>
      </main>
    </div>
  );
}
