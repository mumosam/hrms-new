'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

const BRAND = '#B22698';

function ActivationContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token');
  const [loading, setLoading] = useState(true);
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userName, setUserName] = useState('');

  useEffect(() => {
    if (token) {
      fetch(`/api/auth/activate?token=${token}`)
        .then(res => res.json())
        .then(data => {
          setValid(data.valid);
          setUserEmail(data.email || '');
          setUserName(data.name || '');
          setLoading(false);
        })
        .catch(() => {
          setValid(false);
          setLoading(false);
        });
    } else {
      setLoading(false);
      setValid(false);
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    
    const res = await fetch('/api/auth/activate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password, confirmPassword: confirm }),
    });
    
    const data = await res.json();
    
    if (res.ok) {
      setSuccess('Account activated! Redirecting to login...');
      setTimeout(() => router.push('/login'), 2000);
    } else {
      setError(data.error || 'Failed to activate account');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white p-8 rounded-3xl shadow-2xl">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 mx-auto" style={{ borderColor: BRAND }}></div>
          <p className="text-gray-500 text-sm mt-4 text-center">Validating your activation link...</p>
        </div>
      </div>
    );
  }

  if (!valid || !token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full text-center">
          <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: '#fee2e2' }}>
            <i className="ri-error-warning-line text-3xl text-red-600"></i>
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Invalid or Expired Link</h1>
          <p className="text-gray-600 mb-6">This activation link is invalid or has expired. Please contact HR for assistance.</p>
          <button onClick={() => router.push('/login')} className="px-6 py-2 text-white rounded-lg hover:opacity-90 transition" style={{ background: BRAND }}>
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden">
        <div className="px-6 py-8 text-center" style={{ background: `linear-gradient(135deg, ${BRAND} 0%, #8a1e76 100%)` }}>
          <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(255,255,255,0.2)' }}>
            <i className="ri-user-add-line text-4xl text-white"></i>
          </div>
          <h1 className="text-2xl font-bold text-white">Activate Your Account</h1>
          <p className="text-pink-200 mt-2">Welcome {userName || 'User'}! Set your password to get started.</p>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {success && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-3">
              <p className="text-green-600 text-sm text-center">{success}</p>
            </div>
          )}
          
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3">
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}
          
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email Address</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <i className="ri-mail-line text-gray-400"></i>
              </div>
              <input
                type="email"
                value={userEmail}
                disabled
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border-2 border-gray-100 rounded-xl text-gray-600 outline-none"
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Create Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <i className="ri-lock-line text-gray-400"></i>
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border-2 border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-0 bg-gray-50 focus:bg-white transition-all"
                style={{ borderColor: '#e5e7eb' }}
                placeholder="Enter your password"
                required
              />
            </div>
            <p className="text-xs text-gray-500 mt-1.5">
              <i className="ri-information-line mr-1"></i>
              Password must be at least 8 characters
            </p>
          </div>
          
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Confirm Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <i className="ri-shield-check-line text-gray-400"></i>
              </div>
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border-2 border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-0 bg-gray-50 focus:bg-white transition-all"
                style={{ borderColor: '#e5e7eb' }}
                placeholder="Confirm your password"
                required
              />
            </div>
          </div>
          
          <button
            type="submit"
            className="w-full py-3.5 text-white rounded-xl font-semibold hover:shadow-xl transition-all active:scale-[0.98]"
            style={{ background: `linear-gradient(135deg, ${BRAND} 0%, #8a1e76 100%)` }}
          >
            Activate Account
          </button>
        </form>
      </div>
    </div>
  );
}

export default function ActivateAccountPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white p-8 rounded-3xl shadow-2xl">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 mx-auto" style={{ borderColor: BRAND }}></div>
          <p className="text-gray-500 text-sm mt-4 text-center">Loading...</p>
        </div>
      </div>
    }>
      <ActivationContent />
    </Suspense>
  );
}