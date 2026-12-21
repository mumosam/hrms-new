'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { useAuth } from '../../lib/authContext';

const BRAND = '#B22698';
const BRAND_DARK = '#8a1e76';
const BRAND_LIGHT = '#fdf2fb';

export default function LoginPage() {
  const { login, user, isLoading, isLoggingIn, clearError } = useAuth();
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [requiresActivation, setRequiresActivation] = useState(false);
  const [activationEmail, setActivationEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  // Clear session storage and errors when login page loads
  // IMPORTANT: Do NOT clear localStorage - it will break the authentication flow
  useEffect(() => {
    // Only clear session storage (temporary data), not localStorage (persistent auth)
    sessionStorage.clear();
    if (clearError) clearError();
  }, [clearError]);

  // Check if user is already logged in and redirect accordingly
  useEffect(() => {
    // Only check for existing user if not in the middle of login
    if (!isLoggingIn && !loading) {
      const storedUser = localStorage.getItem('auth_user');
      if (storedUser) {
        try {
          const userData = JSON.parse(storedUser);
          const userRole = userData.role?.toLowerCase();

          console.log('🔍 Found existing user session:', userData.email, 'Role:', userRole);

          // Redirect based on role if user is already authenticated
          if (userData.isFirstLogin) {
            router.replace('/set-password');
          } else if (userRole === 'admin') {
            router.replace('/admin');
          } else if (userRole === 'hr') {
            router.replace('/hr');
          } else if (userRole === 'hod') {
            router.replace('/hod');
          } else if (userRole === 'hos') {
            router.replace('/hos');
          } else if (userData.isIntern || userRole === 'intern') {
            router.replace('/intern');
          } else if (userRole === 'employee') {
            router.replace('/employee');
          } else {
            // Default fallback for any other role
            router.replace('/employee');
          }
        } catch (e) {
          console.error('Error parsing stored user:', e);
          localStorage.removeItem('auth_user');
        }
      }
    }
  }, [router, isLoggingIn, loading]);

  const handleResendActivation = async () => {
    const emailToSend = activationEmail || username;
    
    if (!emailToSend) {
      setResendMessage('Please enter your email address');
      return;
    }
    
    setResending(true);
    setResendMessage('');
    
    try {
      const res = await fetch('/api/auth/resend-activation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailToSend }),
      });
      const data = await res.json();
      
      if (res.ok) {
        setResendMessage(data.message || 'Activation link sent! Check your email.');
      } else {
        setResendMessage(data.error || 'Failed to resend activation link');
      }
    } catch {
      setResendMessage('Network error. Please try again.');
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Clear previous errors
    setError('');
    setRequiresActivation(false);
    
    // Validate inputs
    if (!username.trim() || !password.trim()) {
      setError('Please enter both username/email and password');
      return;
    }
    
    // Prevent multiple submissions
    if (loading || isLoggingIn) {
      console.log('⏳ Login already in progress...');
      return;
    }
    
    setLoading(true);
    
    try {
      const result = await login({ username: username.trim(), password });
      
      if (result.success && result.user) {
        // Login successful - redirect based on role
        const userRole = result.user.role?.toLowerCase();
        console.log('✅ Login successful, redirecting role:', userRole);
        
        if (result.user.isFirstLogin) {
          router.replace('/set-password');
        } else if (userRole === 'admin') {
          router.replace('/admin');
        } else if (userRole === 'hr') {
          router.replace('/hr');
        } else if (userRole === 'hod') {
          router.replace('/hod');
        } else if (userRole === 'hos') {
          router.replace('/hos');
        } else if (result.user.isIntern || userRole === 'intern') {
          router.replace('/intern');
        } else if (userRole === 'employee') {
          router.replace('/employee');
        } else {
          // Default fallback for any other role
          router.replace('/employee');
        }
        return;
      } else if (result.requiresActivation) {
        setRequiresActivation(true);
        setActivationEmail(username.trim());
        setError(result.message || 'Account not activated. Please check your email for activation link.');
      } else {
        setError(result.error || 'Login failed. Please check your credentials and try again.');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${BRAND} 0%, ${BRAND_DARK} 100%)` }}>
        <div className="bg-white p-8 rounded-3xl shadow-2xl">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: `linear-gradient(135deg, ${BRAND} 0%, ${BRAND_DARK} 100%)` }}>
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden">
        <div className="px-8 pt-10 pb-8">
          <div className="flex flex-col items-center mb-8">
            <div className="w-20 h-20 rounded-2xl flex items-center justify-center shadow-lg mb-4" style={{ background: BRAND_LIGHT }}>
              <Image
                src="https://static.readdy.ai/image/724ebe353b2be7ddbcbd1af9bf145acb/1129a928a47473f2ca8ce9477fd8f692.png"
                alt="Uwezo Fund"
                width={56}
                height={56}
                className="rounded-xl"
                style={{ width: 'auto', height: 'auto' }}
              />
            </div>
            <h1 className="text-2xl font-bold text-gray-800">Uwezo Fund HRMS</h1>
            <p className="text-gray-400 text-sm mt-1">Sign in to your portal</p>
            <div className="h-1 w-12 rounded-full mt-3" style={{ background: BRAND }}></div>
          </div>

          {requiresActivation ? (
            <div className="space-y-4">
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <i className="ri-mail-send-line text-yellow-600 text-lg"></i>
                  <p className="text-yellow-800 font-semibold text-sm">Account Not Activated</p>
                </div>
                <p className="text-yellow-700 text-sm mb-4">
                  Please activate your account using the link sent to your email.
                  Check your inbox or spam folder.
                </p>
                <div className="border-t border-yellow-200 pt-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Enter your email to resend activation link:
                  </label>
                  <input
                    type="email"
                    value={activationEmail}
                    onChange={(e) => setActivationEmail(e.target.value)}
                    placeholder="your-email@example.com"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-purple-500 mb-3"
                  />
                  <button
                    onClick={handleResendActivation}
                    disabled={resending}
                    className="w-full py-2 bg-purple-600 text-white rounded-lg text-sm font-semibold hover:bg-purple-700 transition disabled:opacity-50"
                  >
                    {resending ? 'Sending...' : 'Resend Activation Link'}
                  </button>
                  {resendMessage && (
                    <p className={`text-xs mt-2 text-center ${resendMessage.includes('sent') ? 'text-green-600' : 'text-red-600'}`}>
                      {resendMessage}
                    </p>
                  )}
                  <button
                    onClick={() => setRequiresActivation(false)}
                    className="w-full mt-3 py-2 border border-gray-300 text-gray-600 rounded-lg text-sm font-semibold hover:bg-gray-50 transition"
                  >
                    Back to Login
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Email / Username / Employee ID
                </label>
                <div className="relative">
                  <div className="w-5 h-5 flex items-center justify-center absolute left-3.5 top-1/2 -translate-y-1/2">
                    <i className="ri-user-line text-gray-400 text-sm"></i>
                  </div>
                  <input
                    type="text"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder="Enter your email, username, or employee ID"
                    className="w-full pl-10 pr-4 py-3 border-2 border-gray-100 rounded-xl text-sm outline-none transition-all bg-gray-50 focus:bg-white"
                    required
                    disabled={loading || isLoggingIn}
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1.5">
                  Use your registered email, username, or employee ID
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
                <div className="relative">
                  <div className="w-5 h-5 flex items-center justify-center absolute left-3.5 top-1/2 -translate-y-1/2">
                    <i className="ri-lock-line text-gray-400 text-sm"></i>
                  </div>
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-12 py-3 border-2 border-gray-100 rounded-xl text-sm outline-none transition-all bg-gray-50 focus:bg-white"
                    required
                    disabled={loading || isLoggingIn}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(v => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center cursor-pointer"
                    disabled={loading || isLoggingIn}
                  >
                    <i className={`${showPass ? 'ri-eye-off-line' : 'ri-eye-line'} text-gray-400 text-sm`}></i>
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2.5">
                  <i className="ri-error-warning-line text-red-500 text-sm"></i>
                  <p className="text-red-600 text-sm">{error}</p>
                </div>
              )}

              {error && error.toLowerCase().includes('activation') && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setRequiresActivation(true);
                      setActivationEmail(username);
                    }}
                    className="text-purple-600 hover:text-purple-700 text-xs font-medium underline"
                  >
                    Didn't receive the email? Click here to resend activation link
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || isLoggingIn}
                className="w-full py-3.5 rounded-xl text-white font-semibold text-sm cursor-pointer whitespace-nowrap transition-all disabled:opacity-70 disabled:cursor-not-allowed shadow-lg hover:shadow-xl active:scale-[0.98]"
                style={{ background: `linear-gradient(135deg, ${BRAND}, ${BRAND_DARK})` }}
              >
                {(loading || isLoggingIn) ? (
                  <span className="flex items-center justify-center gap-2">
                    <i className="ri-loader-4-line animate-spin"></i> Signing in...
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <i className="ri-login-box-line"></i> Sign In to Portal
                  </span>
                )}
              </button>
            </form>
          )}

          {!requiresActivation && (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => router.push('/resend-activation')}
                className="text-gray-400 hover:text-purple-600 text-xs transition"
              >
                Need help? Resend Activation Link
              </button>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-gray-100 text-center">
            <p className="text-xs text-gray-400 flex items-center justify-center gap-1.5">
              <i className="ri-shield-check-line text-green-500"></i>
              Secured portal — contact your administrator for access
            </p>
          </div>
        </div>

        <div className="px-8 py-4 text-center border-t border-gray-50" style={{ background: BRAND_LIGHT }}>
          <p className="text-xs text-gray-400">© {new Date().getFullYear()} Uwezo Fund · Human Resource Management System</p>
        </div>
      </div>
    </div>
  );
}