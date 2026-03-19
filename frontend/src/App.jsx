import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate, useLocation, useParams } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast'; 

// 🌟 YOUR CANDIDATE VAULT IMPORT (With correct folder path!)
import CandidateDashboard from './Components/CandidateDashboard'; 

const BASE_API_URL = "https://job-board-backend-3nij.onrender.com/api";
const API_URL = `${BASE_API_URL}/jobs`;

const emptyJob = { title: '', company: '', location: '', salary: '', type: 'Full-time', applyUrl: '', description: '', logoUrl: '' };

const SkeletonCard = () => (
  <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4 animate-pulse transition-colors">
    <div className="space-y-3 w-full"><div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div><div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4"></div><div className="flex gap-3 mt-2"><div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-16"></div><div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-20"></div></div></div><div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-xl w-32 mt-4 md:mt-0"></div>
  </div>
);

// THE AUTHENTICATION MODAL
function AuthModal({ isOpen, onClose, setAdminToken }) {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ email: '', password: '', companyName: '' });
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    const endpoint = isLogin ? '/login' : '/register';
    const toastId = toast.loading(isLogin ? "Logging in..." : "Creating account...");

    try {
      const response = await fetch(`${BASE_API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      const data = await response.json();
      
      if (!response.ok) throw new Error(data.error || "Authentication failed");

      if (isLogin) {
        localStorage.setItem('adminToken', data.token);
        setAdminToken(data.token);
        toast.success(`Welcome back, ${data.companyName}!`, { id: toastId });
        onClose();
      } else {
        toast.success("Account created! Check your server logs for the verification link.", { id: toastId, duration: 6000 });
        setIsLogin(true);
      }
    } catch (error) {
      toast.error(error.message, { id: toastId });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in p-4">
      <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl shadow-2xl w-full max-w-md relative border border-gray-100 dark:border-gray-800">
        <button onClick={onClose} className="absolute top-4 right-6 text-2xl text-gray-400 hover:text-gray-900 dark:hover:text-white">&times;</button>
        <h2 className="text-2xl font-black mb-6 text-gray-900 dark:text-white">
          {isLogin ? "Recruiter Login" : "Create Employer Account"}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="block text-sm font-bold mb-1 dark:text-gray-300">Company Name</label>
              <input required className="w-full p-3 border dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 dark:bg-gray-800 dark:text-white" value={formData.companyName} onChange={e => setFormData({...formData, companyName: e.target.value})} placeholder="Acme Corp" />
            </div>
          )}
          <div>
            <label className="block text-sm font-bold mb-1 dark:text-gray-300">Corporate Email</label>
            <input required type="email" className="w-full p-3 border dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 dark:bg-gray-800 dark:text-white" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} placeholder="hr@company.com" />
          </div>
          <div>
            <label className="block text-sm font-bold mb-1 dark:text-gray-300">Password</label>
            <input required type="password" className="w-full p-3 border dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 dark:bg-gray-800 dark:text-white" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} placeholder="••••••••" />
          </div>
          <button type="submit" disabled={isLoading} className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold text-lg hover:bg-blue-700 transition mt-6">
            {isLoading ? "Processing..." : (isLogin ? "Log In" : "Register")}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button onClick={() => setIsLogin(!isLogin)} className="font-bold text-blue-600 hover:underline">
            {isLogin ? "Sign Up" : "Log In"}
          </button>
        </p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <JobBoardApp />
    </BrowserRouter>
  );
}

function JobBoardApp() {
  const [adminToken, setAdminToken] = useState(localStorage.getItem('adminToken') || null);
  const isAdmin = !!adminToken;
  const navigate = useNavigate();
  const location = useLocation();

  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  const [savedJobs, setSavedJobs] = useState(() => JSON.parse(localStorage.getItem('savedJobs') || '[]'));
  
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  useEffect(() => { localStorage.setItem('savedJobs', JSON.stringify(savedJobs)); }, [savedJobs]);

  const toggleSavedJob = (jobId) => {
    setSavedJobs(prev => prev.includes(jobId) ? prev.filter(id => id !== jobId) : [...prev, jobId]);
    toast.success(savedJobs.includes(jobId) ? "Removed from Saved" : "Job Saved!", { icon: savedJobs.includes(jobId) ? '🗑️' : '⭐' });
  };

  useEffect(() => {
    if (isDarkMode) { document.documentElement.classList.add('dark'); localStorage.setItem('theme', 'dark'); } 
    else { document.documentElement.classList.remove('dark'); localStorage.setItem('theme', 'light'); }
  }, [isDarkMode]);

  const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

  const handleAuthClick = () => {
    if (isAdmin) {
      localStorage.removeItem('adminToken');
      setAdminToken(null);
      toast.success("Logged out securely");
      navigate('/');
    } else {
      setIsAuthModalOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-sans relative pb-20 transition-colors duration-300">
      <Toaster position="bottom-right" toastOptions={{ style: { background: isDarkMode ? '#1f2937' : '#fff', color: isDarkMode ? '#fff' : '#111' } }}/>
      
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} setAdminToken={setAdminToken} />

      <nav className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 p-4 flex justify-between items-center px-4 md:px-8 shadow-sm sticky top-0 z-40 transition-colors duration-300">
        <Link to="/" className="text-2xl font-black tracking-tighter hover:opacity-80 transition">
          <span className="text-gray-900 dark:text-white">ZERO</span><span className="text-blue-600 dark:text-blue-500">STATIC</span>
        </Link>
        <div className="flex items-center gap-4 md:gap-6">
          <button onClick={toggleDarkMode} className="text-xl hover:scale-110 transition-transform focus:outline-none">{isDarkMode ? "🌙" : "☀️"}</button>
          
          {/* 🌟 NEW: CANDIDATE VAULT LINK IS HERE */}
          <Link to="/candidates" className="text-sm font-bold text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-500 transition flex items-center gap-1">
            📁 <span className="hidden sm:inline">Vault</span>
          </Link>
          
          <div className="w-px h-6 bg-gray-200 dark:bg-gray-800"></div>

          <button onClick={handleAuthClick} className="text-sm font-bold text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition flex items-center gap-1">
             {isAdmin ? "🔒 Logout" : "🏢 Post a Job"}
          </button>
          
          {isAdmin && location.pathname !== '/admin' && (
            <Link to="/admin" className="bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 px-4 md:px-5 py-2 rounded-lg font-bold hover:bg-gray-800 dark:hover:bg-white transition shadow-md text-sm md:text-base">Dashboard</Link>
          )}
        </div>
      </nav>

      <main className="max-w-3xl mx-auto py-12 px-4">
        <Routes>
          <Route path="/" element={<Home savedJobs={savedJobs} toggleSavedJob={toggleSavedJob} />} />
          <Route path="/job/:id" element={<JobDetail savedJobs={savedJobs} toggleSavedJob={toggleSavedJob} />} />
          <Route path="/admin" element={<AdminDashboard adminToken={adminToken} isAdmin={isAdmin} openAuth={() => setIsAuthModalOpen(true)} />} />
          
          {/* 🌟 NEW: CANDIDATE VAULT ROUTE IS HERE */}
          <Route path="/candidates" element={<CandidateDashboard />} />
        </Routes>
      </main>
    </div>
  );
}

// --- HOME PAGE COMPONENT ---
function Home({ savedJobs, toggleSavedJob }) {
  const [jobs, setJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    setIsLoading(true);
    fetch(`${API_URL}?page=${currentPage}&limit=10`)
      .then(res => res.json())
      .then(data => { setJobs(data.jobs || []); setTotalPages(data.totalPages || 1); setIsLoading(false); })
      .catch(err => { setIsLoading(false); toast.error("Failed to load jobs."); });
  }, [currentPage]);

  const handleApplyClick = (e, jobId, applyUrl) => {
    e.preventDefault(); 
    fetch(`${API_URL}/${jobId}/click`, { method: 'PATCH' }).catch(console.error);
    const url = applyUrl.startsWith('http') ? applyUrl : `https://${applyUrl}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.title.toLowerCase().includes(searchTerm.toLowerCase()) || job.company.toLowerCase().includes(searchTerm.toLowerCase());
    if (activeFilter === "Saved") return matchesSearch && savedJobs.includes(job.id);
    let matchesBadge = true;
    if (activeFilter === "Remote") matchesBadge = job.location.toLowerCase().includes("remote");
    else if (activeFilter !== "All") matchesBadge = job.type.toLowerCase() === activeFilter.toLowerCase();
    return matchesSearch && matchesBadge;
  });

  return (
    <>
      <div className="text-center mb-10 mt-4">
        <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-4">
          Zero noise. <span className="text-blue-600 dark:text-blue-500">Just jobs.</span>
        </h2>
        <p className="text-lg text-gray-500 dark:text-gray-400 max-w-xl mx-auto font-medium">
          No feeds. No influencers. No ghost jobs. Cut through the static and find your next role instantly.
        </p>
      </div>

      <div className="space-y-6">
        <div className="bg-white dark:bg-gray-800 p-2 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex transition-colors duration-300">
          <input type="text" placeholder="Search by title or company..." className="w-full p-3 outline-none bg-transparent font-medium text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2">
          {["All", "Saved", "Full-time", "Contract", "Remote"].map(cat => (
            <button key={cat} onClick={() => setActiveFilter(cat)} className={`px-4 py-2 rounded-full font-bold text-sm whitespace-nowrap transition-colors flex items-center gap-1 ${activeFilter === cat ? "bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 shadow-md" : "bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700"}`}>
              {cat === "Saved" && "⭐"} {cat}
            </button>
          ))}
        </div>
        
        {isLoading ? (
          <div className="space-y-6"><SkeletonCard /><SkeletonCard /><SkeletonCard /></div>
        ) : filteredJobs.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 p-10 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm text-center transition-colors">
            <p className="text-gray-500 dark:text-gray-400 text-lg font-bold">No jobs match your current filters.</p>
            <button onClick={() => {setSearchTerm(""); setActiveFilter("All");}} className="mt-4 text-blue-600 dark:text-blue-400 font-bold hover:underline">Clear Filters</button>
          </div>
        ) : (
           filteredJobs.map(job => (
            <div key={job.id} className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4 group hover:shadow-md transition-all">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full flex-shrink-0 border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-700 flex items-center justify-center relative overflow-hidden">
                  <span className="font-bold text-xl text-gray-500 dark:text-gray-400 absolute">{job.company.charAt(0)}</span>
                  {job.logoUrl && <img src={job.logoUrl} alt={`${job.company} logo`} className="w-full h-full object-cover relative z-10" onError={(e) => { e.target.style.display = 'none'; }} />}
                </div>
                <div>
                  <Link to={`/job/${job.id}`} className="text-xl font-bold text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer">{job.title}</Link>
                  <p className="text-gray-500 dark:text-gray-400 mb-2 mt-1">{job.company} • {job.location}</p>
                  <div className="flex items-center gap-3">
                    <span className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded uppercase font-bold text-gray-700 dark:text-gray-300">{job.type}</span>
                    <span className="font-bold text-gray-900 dark:text-white">{job.salary}</span>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-3 w-full md:w-auto mt-4 md:mt-0">
                <button onClick={() => toggleSavedJob(job.id)} className="text-2xl hover:scale-110 transition-transform p-2 focus:outline-none" title={savedJobs.includes(job.id) ? "Unsave Job" : "Save Job"}>
                  {savedJobs.includes(job.id) ? "⭐" : "☆"}
                </button>
                {job.applyUrl && (
                  <button onClick={(e) => handleApplyClick(e, job.id, job.applyUrl)} className="bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/50 px-6 py-2 rounded-xl font-bold hover:bg-blue-600 dark:hover:bg-blue-600 hover:text-white dark:hover:text-white transition-colors text-center w-full md:w-auto">
                    Apply Now
                  </button>
                )}
              </div>
            </div>
          ))
        )}

        {!isLoading && totalPages > 1 && (
          <div className="flex justify-between items-center mt-8 bg-white dark:bg-gray-800 p-4 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm transition-colors">
            <button onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} disabled={currentPage === 1} className={`px-4 py-2 rounded-lg font-bold transition ${currentPage === 1 ? 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 cursor-not-allowed' : 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900'}`}>Previous</button>
            <span className="text-sm font-bold text-gray-500 dark:text-gray-400">Page {currentPage} of {totalPages}</span>
            <button onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages} className={`px-4 py-2 rounded-lg font-bold transition ${currentPage === totalPages ? 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 cursor-not-allowed' : 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900'}`}>Next</button>
          </div>
        )}
      </div>
    </>
  );
}

// --- JOB DETAIL PAGE COMPONENT ---
function JobDetail({ savedJobs, toggleSavedJob }) {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/${id}`).then(res => res.json()).then(data => { setJob(data); setIsLoading(false); }).catch(err => { toast.error("Failed to load details."); setIsLoading(false); });
  }, [id]);

  const handleApplyClick = () => {
    fetch(`${API_URL}/${id}/click`, { method: 'PATCH' }).catch(console.error);
    const url = job.applyUrl.startsWith('http') ? job.applyUrl : `https://${job.applyUrl}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  if (isLoading) return <div className="mt-10"><SkeletonCard /></div>;
  if (!job) return <div className="text-center py-20 text-xl font-bold dark:text-white">Job not found.</div>;

  return (
    <div className="bg-white dark:bg-gray-800 p-8 md:p-12 rounded-3xl border border-gray-100 dark:border-gray-700 shadow-sm animate-in fade-in zoom-in-95 duration-300 transition-colors">
      <Link to="/" className="text-sm font-bold text-gray-400 dark:text-gray-500 hover:text-gray-900 dark:hover:text-white mb-8 inline-block transition-colors">← Back to all jobs</Link>
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full flex-shrink-0 border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-700 flex items-center justify-center relative overflow-hidden">
            <span className="font-bold text-3xl text-gray-500 dark:text-gray-400 absolute">{job.company.charAt(0)}</span>
            {job.logoUrl && <img src={job.logoUrl} alt={`${job.company} logo`} className="w-full h-full object-cover relative z-10" onError={(e) => { e.target.style.display = 'none'; }} />}
          </div>
          <div><h1 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-white">{job.title}</h1><p className="text-xl text-gray-500 dark:text-gray-400">{job.company}</p></div>
        </div>
        <button onClick={() => toggleSavedJob(job.id)} className="text-3xl hover:scale-110 transition-transform focus:outline-none">{savedJobs.includes(job.id) ? "⭐" : "☆"}</button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-10 p-6 bg-gray-50 dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 transition-colors">
        <div><p className="text-sm text-gray-400 font-bold uppercase tracking-wider mb-1">Location</p><p className="font-bold text-gray-900 dark:text-white">{job.location}</p></div>
        <div><p className="text-sm text-gray-400 font-bold uppercase tracking-wider mb-1">Salary</p><p className="font-bold text-gray-900 dark:text-white">{job.salary}</p></div>
        <div><p className="text-sm text-gray-400 font-bold uppercase tracking-wider mb-1">Type</p><p className="font-bold text-gray-900 dark:text-white">{job.type}</p></div>
      </div>
      {job.description && (<div className="mb-10 text-gray-700 dark:text-gray-300 whitespace-pre-wrap leading-relaxed"><h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">About the Role</h3>{job.description}</div>)}
      <div className="border-t border-gray-100 dark:border-gray-700 pt-8 flex flex-col items-center">
        <p className="text-gray-500 dark:text-gray-400 mb-6 text-center max-w-md">Ready to make your next big career move? Apply directly on the company website below.</p>
        <button onClick={handleApplyClick} className="bg-blue-600 text-white px-10 py-4 rounded-xl font-bold text-lg hover:bg-blue-700 transition shadow-xl shadow-blue-200 dark:shadow-none w-full md:w-auto">Apply for this position</button>
      </div>
    </div>
  );
}

// --- ADMIN DASHBOARD COMPONENT ---
function AdminDashboard({ adminToken, isAdmin, openAuth }) {
  const [jobs, setJobs] = useState([]);
  const [newJob, setNewJob] = useState(emptyJob);
  const [isPublishing, setIsPublishing] = useState(false);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    if (isAdmin) fetch(`${API_URL}?limit=100`).then(res => res.json()).then(data => setJobs(data.jobs || [])).catch(console.error);
  }, [isAdmin]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsPublishing(true);
    const isEditing = editingId !== null;
    const url = isEditing ? `${API_URL}/${editingId}` : API_URL;
    const method = isEditing ? 'PUT' : 'POST';
    const toastId = toast.loading(isEditing ? 'Updating job...' : 'Publishing job...');

    try {
      const response = await fetch(url, { method: method, headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${adminToken}` }, body: JSON.stringify(newJob) });
      if (!response.ok) throw new Error("Failed to save");
      const savedJob = await response.json(); 
      if (isEditing) { setJobs(jobs.map(job => job.id === editingId ? savedJob : job)); toast.success('Job updated successfully!', { id: toastId }); } 
      else { setJobs([savedJob, ...jobs]); toast.success('Job published successfully!', { id: toastId }); }
      setNewJob(emptyJob); setEditingId(null);
    } catch (error) { toast.error('Session expired or unauthorized.', { id: toastId }); } finally { setIsPublishing(false); }
  };

  const handleEditClick = (job) => { setEditingId(job.id); setNewJob(job); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const handleCancelEdit = () => { setEditingId(null); setNewJob(emptyJob); };

  const handleDelete = async (idToRemove) => {
    if (!window.confirm("Are you sure you want to delete this role?")) return;
    try {
      const response = await fetch(`${API_URL}/${idToRemove}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${adminToken}` } });
      if (!response.ok) throw new Error("Unauthorized");
      setJobs(jobs.filter(job => job.id !== idToRemove)); toast.success('Job removed.'); 
    } catch (error) { toast.error('Session expired. Please log in again.'); }
  };

  if (!isAdmin) return (
    <div className="text-center py-20"><h2 className="text-2xl font-bold mb-4 dark:text-white">Employer Portal</h2><p className="text-gray-500 mb-6">You must be logged in to post jobs.</p><button onClick={openAuth} className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold">Log In or Register</button></div>
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div className="bg-gray-900 dark:bg-black text-white p-8 rounded-3xl shadow-lg border dark:border-gray-800 transition-colors">
        <h2 className="text-3xl font-bold mb-2">Employer Dashboard</h2>
        <p className="text-gray-400">Manage your listings and view analytics.</p>
      </div>

      <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm transition-colors">
        <div className="flex justify-between items-center mb-6 border-b dark:border-gray-700 pb-4">
          <h3 className="text-xl font-bold dark:text-white">{editingId ? "Edit Role" : "Post a New Role"}</h3>
          {editingId && <button onClick={handleCancelEdit} className="text-sm font-bold text-gray-500 hover:text-gray-800 dark:hover:text-white">Cancel Edit</button>}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="block text-sm font-bold mb-1 dark:text-gray-300">Job Title</label><input required className="w-full p-3 border dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 dark:bg-gray-900 dark:text-white" value={newJob.title} onChange={(e) => setNewJob({...newJob, title: e.target.value})} /></div>
            <div><label className="block text-sm font-bold mb-1 dark:text-gray-300">Company (Read-Only)</label><input disabled className="w-full p-3 border dark:border-gray-700 rounded-xl outline-none bg-gray-200 dark:bg-gray-800 text-gray-500 cursor-not-allowed" value={newJob.company || "Auto-filled on save"} placeholder="Auto-filled on save" /></div>
            <div><label className="block text-sm font-bold mb-1 dark:text-gray-300">Location</label><input required className="w-full p-3 border dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 dark:bg-gray-900 dark:text-white" value={newJob.location} onChange={(e) => setNewJob({...newJob, location: e.target.value})} /></div>
            <div><label className="block text-sm font-bold mb-1 dark:text-gray-300">Salary</label><input required className="w-full p-3 border dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 dark:bg-gray-900 dark:text-white" value={newJob.salary} onChange={(e) => setNewJob({...newJob, salary: e.target.value})} /></div>
            <div><label className="block text-sm font-bold mb-1 dark:text-gray-300">Job Type</label>
              <select className="w-full p-3 border dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 dark:bg-gray-900 dark:text-white cursor-pointer" value={newJob.type} onChange={(e) => setNewJob({...newJob, type: e.target.value})}><option value="Full-time">Full-time</option><option value="Part-time">Part-time</option><option value="Contract">Contract</option></select>
            </div>
            <div><label className="block text-sm font-bold mb-1 dark:text-gray-300">Application Link</label><input required className="w-full p-3 border dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 dark:bg-gray-900 dark:text-white" value={newJob.applyUrl} onChange={(e) => setNewJob({...newJob, applyUrl: e.target.value})} /></div>
            <div className="md:col-span-2"><label className="block text-sm font-bold mb-1 dark:text-gray-300">Company Logo URL (Optional)</label><input className="w-full p-3 border dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 dark:bg-gray-900 dark:text-white" placeholder="https://logo.com/image.png" value={newJob.logoUrl} onChange={(e) => setNewJob({...newJob, logoUrl: e.target.value})} /></div>
            <div className="md:col-span-2"><label className="block text-sm font-bold mb-1 dark:text-gray-300">Full Job Description</label><textarea rows="5" className="w-full p-3 border dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 dark:bg-gray-900 dark:text-white" placeholder="Describe the role..." value={newJob.description} onChange={(e) => setNewJob({...newJob, description: e.target.value})} /></div>
          </div>
          <button type="submit" disabled={isPublishing} className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold text-lg hover:bg-blue-700 transition mt-4">{isPublishing ? "Saving..." : (editingId ? "Save Changes" : "Publish Listing")}</button>
        </form>
      </div>

      <h3 className="text-xl font-bold mb-4 pt-4 dark:text-white">Manage Active Roles</h3>
      <div className="space-y-4">
        {jobs.map(job => (
          <div key={job.id} className="bg-white dark:bg-gray-800 p-4 rounded-xl border flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all border-gray-100 dark:border-gray-700">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-full flex-shrink-0 border border-gray-200 dark:border-gray-700 bg-gray-200 dark:bg-gray-700 flex items-center justify-center relative overflow-hidden">
                <span className="font-bold text-lg text-gray-500 dark:text-gray-400 absolute">{job.company.charAt(0)}</span>
                {job.logoUrl && <img src={job.logoUrl} alt={`${job.company} logo`} className="w-full h-full object-cover relative z-10" onError={(e) => { e.target.style.display = 'none'; }} />}
              </div>
              <div><div className="flex items-center gap-3 mb-1"><p className="font-bold text-lg dark:text-white">{job.title}</p><span className="bg-green-100 text-green-800 text-xs font-bold px-2 py-1 rounded-md border border-green-200">{job.clicks || 0} Clicks</span></div><p className="text-sm text-gray-500 dark:text-gray-400">{job.company}</p></div>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              <button onClick={() => handleEditClick(job)} className="flex-1 md:flex-none text-blue-600 bg-blue-50 px-4 py-2 rounded-lg font-bold">Edit</button>
              <button onClick={() => handleDelete(job.id)} className="flex-1 md:flex-none text-red-600 bg-red-50 px-4 py-2 rounded-lg font-bold">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}