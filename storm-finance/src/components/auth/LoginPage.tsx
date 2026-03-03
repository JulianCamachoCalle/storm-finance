import { useApp } from '../../context/AppContext'
import { Check, TrendingUp, Shield } from 'lucide-react'

export default function LoginPage() {
  const { signIn, isLoading, error } = useApp()

  return (
    <div className="flex items-center justify-center min-h-screen bg-bg-primary">
      {/* Background gradient orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-finance-blue/5 rounded-full blur-3xl" />
      </div>

      <div className="glass-card rounded-2xl p-10 text-center max-w-md w-[90%] relative z-10 glow-border">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-2">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #3b82f6)' }}>
            <TrendingUp className="w-6 h-6 text-white" />
          </div>
        </div>
        <h1 className="text-3xl font-bold mb-8 tracking-tight">
          Storm<span className="text-accent">Finance</span>
        </h1>

        {/* Features */}
        <div className=" text-left mb-8 space-y-3">
          {[
            { icon: <Check size={14} />, text: 'Dashboard en tiempo real' },
            { icon: <Shield size={14} />, text: 'Datos seguros en tu Google Drive' },
            { icon: <TrendingUp size={14} />, text: 'Control total de tus finanzas' },
          ].map(({ icon, text }) => (
            <div key={text} className="flex items-center gap-3 text-sm text-text-secondary">
              <span className="text-accent">{icon}</span>
              {text}
            </div>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-finance-red/10 text-finance-red text-sm border border-finance-red/20">
            {error}
          </div>
        )}

        {/* Sign In Button */}
        <button
          onClick={signIn}
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-3 px-8 py-3 bg-white text-gray-800 rounded-lg font-medium text-sm hover:bg-gray-100 hover:-translate-y-0.5 hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
          </svg>
          {isLoading ? 'Cargando...' : 'Continuar con Google'}
        </button>
      </div>
    </div>
  )
}
