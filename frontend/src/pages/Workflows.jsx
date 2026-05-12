import React, { useState, useEffect } from 'react';
import workflowService from '../api/workflowService';
import api from '../api/axios';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, FileText, Send, AlertTriangle, 
  CheckCircle, XCircle, Info, ChevronRight,
  TrendingUp, Clock, DollarSign, Zap, User, Trash2,
  Brain, ShieldCheck, Activity, Search, Sparkles
} from 'lucide-react';

import { useSearchParams } from 'react-router-dom';

const Workflows = () => {
  const [searchParams] = useSearchParams();
  const [requests, setRequests] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newRequest, setNewRequest] = useState({
    title: '',
    description: '',
    request_type: 'Purchase',
    amount: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [showDefModal, setShowDefModal] = useState(false);
  const [newDefinition, setNewDefinition] = useState({
    name: '',
    description: '',
    steps: '[]'
  });
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [reviewers, setReviewers] = useState([]);
  const [assigningId, setAssigningId] = useState('');
  const [definitions, setDefinitions] = useState([]);
  const [assignedWorkflows, setAssignedWorkflows] = useState([]);
  const [activeTab, setActiveTab] = useState('requests');
  const [deleteConfirm, setDeleteConfirm] = useState({ show: false, id: null, name: '' });
  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });

  useEffect(() => {
    fetchData();
    
    // Check for direct actions from URL
    if (searchParams.get('action') === 'new') {
      setShowModal(true);
    }

    if (notification.show) {
      const timer = setTimeout(() => setNotification({ ...notification, show: false }), 4000);
      return () => clearTimeout(timer);
    }
  }, [searchParams, notification.show]);

  const fetchData = async () => {
    try {
      const [profileRes, requestsRes] = await Promise.all([
        api.get('/auth/me'),
        workflowService.getRequests()
      ]);
      const profileData = profileRes.data;
      setProfile(profileData);
      
      let filtered = requestsRes;
      const filter = searchParams.get('filter');
      
      if (filter === 'pending') {
        filtered = requestsRes.filter(r => r.status === 'PENDING' || r.status === 'AI_PROCESSING');
      } else if (filter === 'completed') {
        filtered = requestsRes.filter(r => r.status === 'APPROVED' || r.status === 'REJECTED' || r.status === 'COMPLETED');
      } else if (filter === 'ai') {
        filtered = requestsRes.filter(r => r.risk_score > 50 || r.anomaly_flag);
      }
      
      setRequests(filtered);

      if (profileData.role === 'ADMIN' || profileData.role === 'MANAGER') {
        const [usersRes, defsRes] = await Promise.all([
          api.get('/users/'),
          workflowService.getDefinitions()
        ]);
        setReviewers(usersRes.data.filter(u => u.is_active));
        setDefinitions(defsRes);
      } else {
        const assignedRes = await workflowService.getAssignedWorkflows();
        setAssignedWorkflows(assignedRes);
      }
    } catch (err) {
      console.error('Error fetching data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignWorkflow = async (userId, workflowId) => {
    if (!workflowId) return;
    try {
      await workflowService.assignWorkflow(userId, workflowId);
      await fetchData();
      setNotification({ show: true, message: "Automation assigned successfully!", type: 'success' });
    } catch (err) {
      console.error('Error assigning workflow', err);
      setNotification({ show: true, message: "Error assigning automation.", type: 'error' });
    }
  };

  const handleUnassignWorkflow = async (userId, workflowId) => {
    try {
      await workflowService.unassignWorkflow(userId, workflowId);
      await fetchData();
      setNotification({ show: true, message: "Automation unassigned.", type: 'success' });
    } catch (err) {
      console.error('Error unassigning workflow', err);
      setNotification({ show: true, message: "Error unassigning automation.", type: 'error' });
    }
  };

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const createdRequest = await workflowService.createRequest({
        ...newRequest,
        amount: newRequest.amount ? parseFloat(newRequest.amount) : null
      });
      setShowModal(false);
      setNewRequest({ title: '', description: '', request_type: 'Purchase', amount: '' });
      await fetchData();
      setSelectedRequest(createdRequest);
    } catch (err) {
      console.error('Error creating request', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateDefinition = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await workflowService.createDefinition(newDefinition);
      setShowDefModal(false);
      setNewDefinition({ name: '', description: '', steps: '[]' });
      await fetchData();
    } catch (err) {
      console.error('Error creating definition', err);
      alert("Error creating automation template. Check console.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDefinition = async () => {
    if (!deleteConfirm.id) return;
    setSubmitting(true);
    try {
      const res = await workflowService.deleteDefinition(deleteConfirm.id);
      setDeleteConfirm({ show: false, id: null, name: '' });
      await fetchData();
      setNotification({ show: true, message: res.message || "Automation deleted.", type: 'success' });
    } catch (err) {
      console.error('Error deleting definition', err);
      setNotification({ show: true, message: "Error deleting automation.", type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReassign = async (requestId) => {
    if (!assigningId) return;
    try {
      await workflowService.reassignRequest(requestId, assigningId);
      await fetchData();
      setAssigningId('');
    } catch (err) {
      console.error('Error reassigning request', err);
    }
  };

  const handleReview = async (id, decision) => {
    try {
      await workflowService.reviewRequest(id, decision, 'Approved via dashboard');
      await fetchData();
      setSelectedRequest(null);
    } catch (err) {
      console.error('Error reviewing request', err);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'PENDING': return 'text-amber-400 bg-amber-400/10 border-amber-400/20';
      case 'AI_PROCESSING': return 'text-indigo-400 bg-indigo-400/10 border-indigo-400/20';
      case 'APPROVED': return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
      case 'REJECTED': return 'text-rose-400 bg-rose-400/10 border-rose-400/20';
      case 'COMPLETED': return 'text-sky-400 bg-sky-400/10 border-sky-400/20';
      default: return 'text-slate-400 bg-slate-400/10 border-slate-400/20';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'PENDING': return <Clock className="w-5 h-5" />;
      case 'AI_PROCESSING': return <Brain className="w-5 h-5 animate-pulse" />;
      case 'APPROVED': return <CheckCircle className="w-5 h-5" />;
      case 'REJECTED': return <XCircle className="w-5 h-5" />;
      case 'COMPLETED': return <Zap className="w-5 h-5" />;
      default: return <Info className="w-5 h-5" />;
    }
  };

  if (loading) return <div className="flex justify-center py-20 text-slate-400">Loading workflows...</div>;

  const isManager = profile?.role === 'MANAGER' || profile?.role === 'ADMIN';
  const canReview = isManager || (selectedRequest && selectedRequest.manager_id === profile?.id);

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-50 py-8 relative">
      {/* Custom Toast Notification */}
      <AnimatePresence>
        {notification.show && (
          <motion.div 
            initial={{ opacity: 0, y: -50, x: '-50%' }}
            animate={{ opacity: 1, y: 20, x: '-50%' }}
            exit={{ opacity: 0, y: -50, x: '-50%' }}
            className={`fixed top-0 left-1/2 z-[200] px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border backdrop-blur-xl ${
              notification.type === 'success' 
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' 
                : 'bg-rose-500/20 border-rose-500/50 text-rose-400'
            }`}
          >
            {notification.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
            <span className="font-bold text-sm">{notification.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-400 to-sky-400 bg-clip-text text-transparent">
              Workflow Automation
            </h1>
            <p className="text-slate-400">Manage and track your approval requests with AI insights.</p>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={() => setActiveTab(activeTab === 'requests' ? 'automations' : 'requests')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold transition-all border ${
                activeTab === 'automations' ? 'bg-indigo-500/20 border-indigo-500 text-indigo-400' : 'bg-slate-800 border-slate-700 text-slate-400'
              }`}
            >
              <Zap className="w-5 h-5" />
              {isManager ? 'Manage Automations' : 'My Automations'}
            </button>
            {profile?.role === 'USER' && (
              <button 
                onClick={() => setShowModal(true)}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-semibold transition-all shadow-lg shadow-indigo-500/20"
              >
                <Plus className="w-5 h-5" />
                New Request
              </button>
            )}
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex gap-6 border-b border-slate-800 mb-8">
          <button 
            onClick={() => setActiveTab('requests')}
            className={`pb-4 px-2 text-sm font-bold tracking-wider uppercase transition-all ${
              activeTab === 'requests' ? 'text-indigo-400 border-b-2 border-indigo-400' : 'text-slate-500'
            }`}
          >
            Requests
          </button>
          <button 
            onClick={() => setActiveTab('automations')}
            className={`pb-4 px-2 text-sm font-bold tracking-wider uppercase transition-all ${
              activeTab === 'automations' ? 'text-indigo-400 border-b-2 border-indigo-400' : 'text-slate-500'
            }`}
          >
            {isManager ? 'Automations & Users' : 'Available Automations'}
          </button>
        </div>

        {activeTab === 'requests' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Requests List */}
            <div className="lg:col-span-2 space-y-4">
              <h2 className="text-xl font-semibold text-slate-300 flex items-center gap-2 mb-4">
                <FileText className="w-5 h-5" />
                {isManager ? 'Requests for Review' : 'My Requests'}
              </h2>
              
              {requests.length === 0 ? (
                <div className="glass-card p-12 text-center border-dashed border-slate-700">
                  <Info className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                  <p className="text-slate-500">No requests found. Create one to get started!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {requests.map((req) => (
                    <motion.div 
                      key={req.id}
                      layoutId={`req-${req.id}`}
                      onClick={() => setSelectedRequest(req)}
                      className="glass-card p-5 cursor-pointer hover:border-indigo-500/50 transition-all group"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex gap-4">
                          <div className={`p-3 rounded-xl ${getStatusColor(req.status)} bg-opacity-10 border transition-all group-hover:scale-110`}>
                            {getStatusIcon(req.status)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-bold text-slate-100 group-hover:text-indigo-400 transition-colors">
                                {req.title}
                              </h3>
                              {req.anomaly_flag && (
                                <span className="bg-rose-500/20 text-rose-400 text-[8px] font-black px-1.5 py-0.5 rounded-sm border border-rose-500/20 uppercase tracking-tighter">Anomaly</span>
                              )}
                              {req.risk_score > 70 && (
                                <span className="bg-amber-500/20 text-amber-400 text-[8px] font-black px-1.5 py-0.5 rounded-sm border border-amber-500/20 uppercase tracking-tighter">High Risk</span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="text-xs text-slate-500 flex items-center gap-1">
                                <DollarSign className="w-3 h-3" />
                                {req.amount ? req.amount.toLocaleString() : 'N/A'}
                              </span>
                              <span className="text-xs text-slate-500">•</span>
                              <span className="text-xs text-slate-500">{req.request_type}</span>
                              <span className="text-xs text-slate-500">•</span>
                              <span className="text-xs text-slate-500">{new Date(req.created_at).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <div className={`px-3 py-1 rounded-full text-[10px] font-black tracking-wider border shadow-sm ${getStatusColor(req.status)}`}>
                            {req.status}
                          </div>
                          {req.risk_score !== null && (
                            <div className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">
                              AI Risk: <span className={req.risk_score > 70 ? 'text-rose-400' : 'text-emerald-400'}>{req.risk_score}%</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Details Panel / Stats */}
            <div className="space-y-6">
              <div className="glass-card p-6">
                <h3 className="font-semibold text-slate-300 mb-4 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-indigo-400" />
                  System Status
                </h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-400">Total Requests</span>
                    <span className="font-bold text-slate-200">{requests.length}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-400">Avg Risk Score</span>
                    <span className="font-bold text-indigo-400">
                      {requests.length > 0 ? Math.round(requests.reduce((acc, r) => acc + (r.risk_score || 0), 0) / requests.length) : 0}%
                    </span>
                  </div>
                </div>
              </div>

              {selectedRequest && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="glass-card p-6 border-indigo-500/30"
                >
                  <div className="flex justify-between items-start mb-6">
                    <h3 className="font-bold text-xl text-slate-100">{selectedRequest.title}</h3>
                    <button onClick={() => setSelectedRequest(null)} className="text-slate-500 hover:text-white">
                      <XCircle className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <label className="text-[10px] uppercase font-bold text-slate-500 tracking-widest block mb-2">Description</label>
                      <p className="text-sm text-slate-300 leading-relaxed">{selectedRequest.description}</p>
                    </div>

                    {/* AI INSIGHTS SECTION */}
                    {selectedRequest.status === 'AI_PROCESSING' ? (
                      <div className="bg-indigo-900/10 border border-indigo-500/20 rounded-2xl p-8 flex flex-col items-center justify-center text-center space-y-4">
                        <div className="relative">
                          <div className="absolute inset-0 bg-indigo-500 rounded-full blur-xl opacity-20 animate-pulse" />
                          <Brain className="w-12 h-12 text-indigo-400 animate-bounce relative z-10" />
                        </div>
                        <div>
                          <h4 className="text-lg font-bold text-slate-100">AI Engine Analyzing...</h4>
                          <p className="text-sm text-slate-400">Our neural network is evaluating risk, urgency, and patterns.</p>
                        </div>
                        <div className="w-full max-w-xs h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: "0%" }}
                            animate={{ width: "100%" }}
                            transition={{ duration: 2, repeat: Infinity }}
                            className="h-full bg-indigo-500"
                          />
                        </div>
                      </div>
                    ) : (selectedRequest.ai_summary || selectedRequest.risk_score !== null) && (
                      <div className="relative overflow-hidden bg-[#1e293b]/50 border border-indigo-500/30 rounded-2xl p-6 shadow-2xl backdrop-blur-md">
                        {/* Background glow */}
                        <div className="absolute -top-24 -right-24 w-48 h-48 bg-indigo-500/10 blur-3xl rounded-full" />
                        
                        <div className="relative z-10">
                          <div className="flex items-center justify-between mb-6">
                            <h4 className="text-sm font-bold text-indigo-400 uppercase tracking-[0.2em] flex items-center gap-2">
                              <Brain className="w-5 h-5" />
                              AI Intelligence Report
                            </h4>
                            {selectedRequest.ai_suggestion && (
                              <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border shadow-sm ${
                                selectedRequest.ai_suggestion === 'Approve' 
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                                  : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                              }`}>
                                {selectedRequest.ai_suggestion}
                              </div>
                            )}
                          </div>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                            {/* Risk Analysis Card */}
                            <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-700/50">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-[10px] font-bold text-slate-500 uppercase">Risk Level</span>
                                <span className={`text-xs font-bold ${selectedRequest.risk_score > 70 ? 'text-rose-400' : 'text-emerald-400'}`}>
                                  {selectedRequest.risk_score > 70 ? 'High Risk' : 'Low Risk'}
                                </span>
                              </div>
                              <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden mb-2">
                                <motion.div 
                                  initial={{ width: 0 }}
                                  animate={{ width: `${selectedRequest.risk_score || 0}%` }}
                                  transition={{ duration: 1, ease: "easeOut" }}
                                  className={`h-full rounded-full ${
                                    selectedRequest.risk_score > 70 ? 'bg-gradient-to-r from-rose-600 to-rose-400' : 'bg-gradient-to-r from-emerald-600 to-emerald-400'
                                  }`}
                                />
                              </div>
                              <div className="flex justify-between items-baseline">
                                <span className="text-2xl font-black text-slate-100">{selectedRequest.risk_score || 0}%</span>
                                <span className="text-[10px] text-slate-500">Security Score</span>
                              </div>
                            </div>

                            {/* Urgency Analysis Card */}
                            <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-700/50">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-[10px] font-bold text-slate-500 uppercase">Priority</span>
                                <Activity className="w-3 h-3 text-indigo-400" />
                              </div>
                              <div className="flex items-center gap-3">
                                <div className={`w-3 h-3 rounded-full ${
                                  selectedRequest.urgency === 'High' ? 'bg-rose-500 animate-pulse' : 
                                  selectedRequest.urgency === 'Medium' ? 'bg-amber-500' : 'bg-emerald-500'
                                }`} />
                                <span className="text-xl font-black text-slate-100 uppercase tracking-tight">{selectedRequest.urgency || 'Normal'}</span>
                              </div>
                              <p className="text-[10px] text-slate-500 mt-2">Determined by content analysis</p>
                            </div>
                          </div>

                          {selectedRequest.ai_summary && (
                            <div className="bg-indigo-500/5 rounded-xl p-4 border border-indigo-500/10 mb-6 relative group overflow-hidden">
                              <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500" />
                              <h5 className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                                <Info className="w-3 h-3" />
                                Executive Summary
                              </h5>
                              <p className="text-xs text-slate-300 leading-relaxed italic font-serif">
                                "{selectedRequest.ai_summary}"
                              </p>
                            </div>
                          )}

                          {selectedRequest.anomaly_flag && (
                            <motion.div 
                              initial={{ x: -10, opacity: 0 }}
                              animate={{ x: 0, opacity: 1 }}
                              className="flex items-center gap-3 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 mb-6"
                            >
                              <div className="p-2 bg-rose-500/20 rounded-lg">
                                <AlertTriangle className="w-5 h-5" />
                              </div>
                              <div>
                                <span className="text-[10px] font-black uppercase tracking-tighter block text-rose-300">Security Alert</span>
                                <span className="text-xs font-bold">Anomaly detected: This request deviates from typical patterns.</span>
                              </div>
                            </motion.div>
                          )}

                          <div className="flex items-center gap-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                            <div className="flex items-center gap-1.5">
                              <ShieldCheck className="w-4 h-4 text-emerald-500/70" />
                              Verified Logic
                            </div>
                            <div className="w-1 h-1 rounded-full bg-slate-700" />
                            <div className="flex items-center gap-1.5">
                              <Zap className="w-4 h-4 text-amber-500/70" />
                              Real-time Scan
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* AUTOMATED TASK RESULTS SECTION */}
                    {selectedRequest.task_results && (
                      <div className="mt-8 pt-8 border-t border-slate-800">
                        <div className="flex items-center justify-between mb-6">
                          <h4 className="text-xs font-bold text-sky-400 uppercase tracking-[0.2em] flex items-center gap-2">
                            <Search className="w-4 h-4" />
                            Deep Intelligence Scan
                          </h4>
                          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-slate-800/50 px-2 py-1 rounded border border-slate-700/50">
                            Source: Web Engine V2
                          </div>
                        </div>
                        
                        <div className="relative group">
                          <div className="absolute -inset-0.5 bg-gradient-to-r from-sky-500 to-indigo-500 rounded-2xl blur opacity-10 group-hover:opacity-20 transition-opacity" />
                          <div className="relative bg-[#0f172a]/80 border border-slate-800 rounded-2xl p-6 shadow-xl backdrop-blur-sm">
                            <div className="text-sm text-slate-300 font-sans leading-relaxed whitespace-pre-wrap">
                              {selectedRequest.task_results}
                            </div>
                            <div className="mt-4 flex items-center gap-2 text-[10px] text-slate-500 font-bold uppercase tracking-[0.1em]">
                              <Sparkles className="w-3 h-3 text-sky-400" />
                              Data verified against global sources
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* REASSIGN SECTION */}
                    {isManager && selectedRequest.status === 'PENDING' && (
                      <div className="pt-4 border-t border-slate-800">
                        <label className="text-[10px] uppercase font-bold text-slate-500 tracking-widest block mb-3">Reassign to Reviewer</label>
                        <div className="flex gap-2">
                          <select 
                            value={assigningId}
                            onChange={(e) => setAssigningId(e.target.value)}
                            className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                          >
                            <option value="">Select Reviewer...</option>
                            {reviewers.map(rev => (
                              <option key={rev.id} value={rev.id}>{rev.full_name || rev.email} ({rev.role})</option>
                            ))}
                          </select>
                          <button 
                            onClick={() => handleReassign(selectedRequest.id)}
                            disabled={!assigningId}
                            className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-bold transition-all"
                          >
                            Reassign
                          </button>
                        </div>
                      </div>
                    )}

                    {canReview && selectedRequest.status === 'PENDING' && (
                      <div className="flex gap-3 pt-4 border-t border-slate-800">
                        <button 
                          onClick={() => handleReview(selectedRequest.id, 'APPROVE')}
                          className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2"
                        >
                          <CheckCircle className="w-4 h-4" /> Approve
                        </button>
                        <button 
                          onClick={() => handleReview(selectedRequest.id, 'REJECT')}
                          className="flex-1 bg-rose-600 hover:bg-rose-500 text-white py-2.5 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2"
                        >
                          <XCircle className="w-4 h-4" /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* AUTOMATIONS VIEW */}
            {isManager ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Workflow Templates */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-semibold text-slate-300 flex items-center gap-2">
                      <Zap className="w-5 h-5 text-indigo-400" />
                      Workflow Automations (Admin Created)
                    </h2>
                    {profile?.role === 'ADMIN' && (
                      <button 
                        onClick={() => setShowDefModal(true)}
                        className="flex items-center gap-2 bg-indigo-600/20 hover:bg-indigo-600 text-indigo-400 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all border border-indigo-500/30"
                      >
                        <Plus className="w-4 h-4" />
                        New Template
                      </button>
                    )}
                  </div>
                  <div className="space-y-4">
                    {definitions.map(def => (
                      <div key={def.id} className="glass-card p-5 border-indigo-500/20 group">
                        <div className="flex justify-between items-start mb-3">
                          <h3 className="font-bold text-slate-100">{def.name}</h3>
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${def.is_active ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-500/10 text-slate-500'}`}>
                              {def.is_active ? 'ACTIVE' : 'INACTIVE'}
                            </span>
                            {profile?.role === 'ADMIN' && (
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeleteConfirm({ show: true, id: def.id, name: def.name });
                                }}
                                className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                                title="Delete Template"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-slate-400 mb-4">{def.description}</p>
                        
                        <div className="flex justify-between items-center gap-3">
                          <div className="flex-1 text-[10px] font-mono bg-slate-900/50 p-2 rounded text-slate-500 overflow-hidden text-ellipsis whitespace-nowrap">
                            Logic: {def.steps}
                          </div>
                          
                          <div className="flex-shrink-0">
                            <select 
                              className="bg-indigo-500/10 border border-indigo-500/30 rounded px-2 py-1 text-[10px] text-indigo-300 font-bold focus:outline-none focus:bg-indigo-600 focus:text-white transition-all cursor-pointer"
                              onChange={(e) => {
                                handleAssignWorkflow(e.target.value, def.id);
                                e.target.value = '';
                              }}
                              value=""
                            >
                              <option value="">Assign to...</option>
                              {reviewers.filter(u => u.role !== 'ADMIN' && u.id !== profile?.id).map(user => (
                                <option key={user.id} value={user.id}>{user.full_name || user.username}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* User Assignment */}
                <div className="space-y-4">
                  <h2 className="text-xl font-semibold text-slate-300 flex items-center gap-2 mb-4">
                    <User className="w-5 h-5 text-sky-400" />
                    Assign Automations to Users
                  </h2>
                  
                  <div className="grid grid-cols-1 gap-4">
                    {reviewers.filter(u => u.id !== profile?.id && u.role !== 'ADMIN').length === 0 ? (
                      <div className="glass-card p-8 text-center text-slate-500 border-dashed">
                        No other eligible users found in the system.
                      </div>
                    ) : (
                      reviewers.filter(u => u.id !== profile?.id && u.role !== 'ADMIN').map(user => (
                        <div key={user.id} className="glass-card p-5 border-slate-700/50 hover:border-indigo-500/30 transition-all">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-indigo-400 font-bold border border-slate-700">
                                {(user.full_name || user.username || 'U').charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <h4 className="font-bold text-slate-200 text-sm">{user.full_name || user.username}</h4>
                                <p className="text-[10px] text-slate-500">{user.email} • <span className="text-indigo-400/70">{user.role}</span></p>
                              </div>
                            </div>
                            
                            <div className="flex flex-col items-end gap-3">
                              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Assign New Workflow</span>
                              <select 
                                className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500 min-w-[180px]"
                                onChange={(e) => {
                                  handleAssignWorkflow(user.id, e.target.value);
                                  e.target.value = '';
                                }}
                                value=""
                              >
                                <option value="">Select to Add...</option>
                                {definitions.map(def => (
                                  <option key={def.id} value={def.id}>{def.name}</option>
                                ))}
                              </select>
                            </div>
                          </div>
                          
                          {user.assigned_workflow_ids && user.assigned_workflow_ids.length > 0 && (
                            <div className="mt-4 pt-4 border-t border-slate-800/50">
                              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Current Assignments</span>
                              <div className="flex flex-wrap gap-2">
                                {user.assigned_workflow_ids.map(wid => {
                                  const def = definitions.find(d => d.id === wid);
                                  return def ? (
                                    <div key={wid} className="flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 rounded-full pl-3 pr-1 py-1">
                                      <span className="text-[10px] text-indigo-300 font-bold">{def.name}</span>
                                      <button 
                                        onClick={() => handleUnassignWorkflow(user.id, wid)}
                                        className="p-1 hover:bg-indigo-500/20 rounded-full transition-colors"
                                      >
                                        <XCircle className="w-3 h-3 text-indigo-400" />
                                      </button>
                                    </div>
                                  ) : null;
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-w-4xl mx-auto">
                <div className="flex justify-between items-center mb-8">
                  <h2 className="text-2xl font-bold">My Automation Portal</h2>
                  <div className="px-4 py-1 bg-indigo-500/20 border border-indigo-500/30 rounded-full">
                    <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">
                      {assignedWorkflows.length} Assigned Automations
                    </span>
                  </div>
                </div>

                {assignedWorkflows.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {assignedWorkflows.map(workflow => (
                      <motion.div 
                        key={workflow.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="glass-card p-6 border-indigo-500/30 hover:border-indigo-500/60 transition-all group flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-4 mb-4">
                            <div className="p-3 bg-indigo-500/20 rounded-xl group-hover:scale-110 transition-transform">
                              <Zap className="w-6 h-6 text-indigo-400" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-100">{workflow.name}</h3>
                          </div>
                          
                          <p className="text-sm text-slate-400 mb-6 line-clamp-3">
                            {workflow.description || 'This automation handles your requests automatically using AI analysis and predefined business rules.'}
                          </p>
                        </div>

                        <button 
                          onClick={() => {
                            setNewRequest({...newRequest, workflow_id: workflow.id});
                            setShowModal(true);
                          }}
                          className="w-full bg-indigo-600/20 hover:bg-indigo-600 text-indigo-400 hover:text-white py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 border border-indigo-500/30"
                        >
                          <Send className="w-4 h-4" />
                          Submit Request
                        </button>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="glass-card p-12 text-center border-dashed border-slate-700">
                    <Info className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-slate-300 mb-2">No Automation Assigned</h3>
                    <p className="text-slate-500">Contact your manager to have a workflow automation assigned to your account.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create Request Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowModal(false)}
              className="absolute inset-0 bg-[#020617]/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-lg glass-card p-8 border-indigo-500/30"
            >
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
                <div className="p-2 bg-indigo-500/20 rounded-lg">
                  <Send className="w-6 h-6 text-indigo-400" />
                </div>
                Submit New Request
              </h2>

              <form onSubmit={handleCreateRequest} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Request Title</label>
                  <input 
                    type="text"
                    required
                    value={newRequest.title}
                    onChange={(e) => setNewRequest({...newRequest, title: e.target.value})}
                    placeholder="e.g. MacBook Pro for Developer Team"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Automation Workflow</label>
                    <select 
                      required
                      value={newRequest.workflow_id || ''}
                      onChange={(e) => setNewRequest({...newRequest, workflow_id: parseInt(e.target.value)})}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-indigo-500 transition-all"
                    >
                      <option value="">Select Workflow...</option>
                      {assignedWorkflows.map(wf => (
                        <option key={wf.id} value={wf.id}>{wf.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Type</label>
                    <select 
                      value={newRequest.request_type}
                      onChange={(e) => setNewRequest({...newRequest, request_type: e.target.value})}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-indigo-500 transition-all"
                    >
                      <option value="Purchase">Purchase</option>
                      <option value="Leave">Leave</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Amount ($)</label>
                  <input 
                    type="number"
                    value={newRequest.amount}
                    onChange={(e) => setNewRequest({...newRequest, amount: e.target.value})}
                    placeholder="0.00"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-indigo-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Description / Reason</label>
                  <textarea 
                    rows="4"
                    required
                    value={newRequest.description}
                    onChange={(e) => setNewRequest({...newRequest, description: e.target.value})}
                    placeholder="Please provide details for the approval..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-indigo-500 transition-all resize-none"
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 py-3 rounded-xl font-bold transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={submitting}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50"
                  >
                    {submitting ? 'Processing...' : 'Submit Request'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Definition Modal (Admin Only) */}
      <AnimatePresence>
        {showDefModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDefModal(false)}
              className="absolute inset-0 bg-[#020617]/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-2xl glass-card p-8 border-indigo-500/30"
            >
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-3">
                <div className="p-2 bg-indigo-500/20 rounded-lg">
                  <Zap className="w-6 h-6 text-indigo-400" />
                </div>
                Create New Automation Template
              </h2>

              <form onSubmit={handleCreateDefinition} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Automation Name</label>
                  <input 
                    type="text"
                    required
                    value={newDefinition.name}
                    onChange={(e) => setNewDefinition({...newDefinition, name: e.target.value})}
                    placeholder="e.g. Standard Purchase Approval"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-indigo-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Description</label>
                  <textarea 
                    rows="2"
                    required
                    value={newDefinition.description}
                    onChange={(e) => setNewDefinition({...newDefinition, description: e.target.value})}
                    placeholder="Describe what this automation does..."
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-indigo-500 transition-all resize-none"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest">Logic Steps (JSON)</label>
                    <button 
                      type="button"
                      onClick={() => setNewDefinition({
                        ...newDefinition,
                        steps: JSON.stringify([
                          { "id": "1", "type": "ai_analysis", "config": {}, "next": "2" },
                          { "id": "2", "type": "update_status", "config": { "status": "AI_PROCESSING" }, "next": "3" },
                          { "id": "3", "type": "condition", "config": { "field": "risk_score", "operator": "lt", "value": 50, "true_next": "4", "false_next": "5" } },
                          { "id": "4", "type": "update_status", "config": { "status": "APPROVED" } },
                          { "id": "5", "type": "update_status", "config": { "status": "PENDING" } }
                        ], null, 2)
                      })}
                      className="text-[10px] text-indigo-400 hover:underline"
                    >
                      Load Standard AI Template
                    </button>
                  </div>
                  <textarea 
                    rows="8"
                    required
                    value={newDefinition.steps}
                    onChange={(e) => setNewDefinition({...newDefinition, steps: e.target.value})}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-indigo-300 font-mono text-xs focus:outline-none focus:border-indigo-500 transition-all"
                  />
                  <p className="text-[10px] text-slate-500 mt-2">
                    Define the sequence of nodes. Node types: ai_analysis, update_status, condition, assign_manager.
                  </p>
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    type="button"
                    onClick={() => setShowDefModal(false)}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 py-3 rounded-xl font-bold transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={submitting}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50"
                  >
                    {submitting ? 'Creating...' : 'Create Template'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirm.show && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteConfirm({ show: false, id: null, name: '' })}
              className="absolute inset-0 bg-[#020617]/90 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-md glass-card p-8 border-rose-500/30 text-center"
            >
              <div className="w-20 h-20 bg-rose-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-rose-500/30">
                <Trash2 className="w-10 h-10 text-rose-500" />
              </div>
              
              <h2 className="text-2xl font-bold text-slate-100 mb-2">Delete Automation?</h2>
              <p className="text-slate-400 mb-8">
                Are you sure you want to delete <span className="text-rose-400 font-bold">"{deleteConfirm.name}"</span>? 
                This action cannot be undone.
              </p>

              <div className="flex gap-4">
                <button 
                  onClick={() => setDeleteConfirm({ show: false, id: null, name: '' })}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 py-3 rounded-xl font-bold transition-all border border-slate-700"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleDeleteDefinition}
                  disabled={submitting}
                  className="flex-1 bg-rose-600 hover:bg-rose-500 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-rose-500/20 disabled:opacity-50"
                >
                  {submitting ? 'Deleting...' : 'Yes, Delete'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Workflows;
