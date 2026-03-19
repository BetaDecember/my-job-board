import { useState } from 'react';

export default function CandidateDashboard() {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [token, setToken] = useState(localStorage.getItem('candidateToken') || '');
  const [resumeUrl, setResumeUrl] = useState(localStorage.getItem('candidateResume') || '');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    
    const endpoint = isLogin ? '/api/candidate/login' : '/api/candidate/register';
    
    try {
      const res = await fetch(`${backendUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || 'Authentication failed');
      
      if (isLogin) {
        setToken(data.token);
        setResumeUrl(data.resumeUrl || '');
        localStorage.setItem('candidateToken', data.token);
        localStorage.setItem('candidateResume', data.resumeUrl || '');
        setMessage('Successfully logged in!');
      } else {
        setMessage('Registration successful! Please log in.');
        setIsLogin(true);
      }
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    if (file.type !== 'application/pdf') {
      setMessage('Please upload a PDF file.');
      return;
    }

    setLoading(true);
    setMessage('Uploading to secure vault...');

    const uploadData = new FormData();
    uploadData.append('resume', file);

    try {
      const res = await fetch(`${backendUrl}/api/candidate/resume`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: uploadData // Notice we do NOT set Content-Type here; the browser handles it for FormData!
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      setResumeUrl(data.resumeUrl);
      localStorage.setItem('candidateResume', data.resumeUrl);
      setMessage('Resume uploaded successfully! 🚀');
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setToken('');
    setResumeUrl('');
    localStorage.removeItem('candidateToken');
    localStorage.removeItem('candidateResume');
    setMessage('Logged out.');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-xl shadow-lg border border-gray-100">
        
        {/* --- AUTHENTICATED STATE (DASHBOARD) --- */}
        {token ? (
          <div className="text-center space-y-6">
            <h2 className="text-3xl font-extrabold text-gray-900">Your Vault</h2>
            <p className="text-gray-500">Manage your 1-Click Apply resume here.</p>
            
            {resumeUrl ? (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-green-700 font-semibold mb-2">✅ Resume is active</p>
                <a href={resumeUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline text-sm">
                  View Current Resume
                </a>
              </div>
            ) : (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-yellow-700 text-sm">No resume found. Upload one to start applying!</p>
              </div>
            )}

            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Upload New PDF Resume</label>
              <input 
                type="file" 
                accept="application/pdf"
                onChange={handleFileUpload}
                disabled={loading}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
              />
            </div>

            {message && <p className="text-sm font-medium text-blue-600">{message}</p>}

            <button onClick={logout} className="mt-8 w-full py-2 px-4 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50">
              Log Out
            </button>
          </div>
        ) : (
          
          /* --- UNAUTHENTICATED STATE (LOGIN/REGISTER) --- */
          <div className="space-y-6">
            <h2 className="text-center text-3xl font-extrabold text-gray-900">
              {isLogin ? 'Candidate Login' : 'Join Zero Static'}
            </h2>
            
            <form onSubmit={handleAuth} className="space-y-4">
              {!isLogin && (
                <input type="text" placeholder="Full Name" required className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 text-gray-900 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              )}
              <input type="email" placeholder="Email Address" required className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 text-gray-900 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
              <input type="password" placeholder="Password" required className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 text-gray-900 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />

              <button type="submit" disabled={loading} className="w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
                {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Create Account')}
              </button>
            </form>

            {message && <p className="text-center text-sm text-red-600">{message}</p>}

            <div className="text-center">
              <button type="button" onClick={() => setIsLogin(!isLogin)} className="text-sm text-blue-600 hover:text-blue-500">
                {isLogin ? "Don't have an account? Sign up" : "Already have an account? Log in"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}