import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  User, Shield, Calendar, Mail, CheckCircle2, Activity, 
  Bell, FileSearch, Send, Zap, Users, BarChart3, Clock, TrendingUp 
} from 'lucide-react';
import workflowService from '../api/workflowService';

const Dashboard = () => {
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const profRes = await api.get('/auth/me');
        setProfile(profRes.data);
        
        if (profRes.data.role === 'ADMIN' || profRes.data.role === 'MANAGER') {
          const statsRes = await workflowService.getStats();
          setStats(statsRes);
        }
      } catch (err) {
        console.error('Failed to fetch dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="flex justify-center py-20 text-slate-400">Loading dashboard...</div>;

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-50">
      <div className="container mx-auto py-8 space-y-8">
      <header>
        <h1 className="text-3xl font-bold mb-2">Welcome back, {profile?.username || profile?.email || 'User'}!</h1>
        <p className="text-slate-400">Here's what's happening with your account today.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-card p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-300">Profile Info</h3>
            <User className="w-5 h-5 text-indigo-400" />
          </div>
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <Mail className="w-4 h-4 text-slate-500" />
              <span className="text-slate-400">{profile?.email}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Shield className="w-4 h-4 text-slate-500" />
              <span className="bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider">
                {profile?.role}
              </span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Calendar className="w-4 h-4 text-slate-500" />
              <span className="text-slate-400">Joined {new Date(profile?.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6 border-l-4 border-l-emerald-500"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-300">Subscription</h3>
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold mb-1 uppercase">{profile?.subscription_plan || 'Free'}</p>
          <p className="text-xs text-slate-500">Status: {profile?.subscription_status || 'Active'}</p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-300">Credits</h3>
            <Zap className="w-5 h-5 text-amber-400" />
          </div>
          <p className="text-3xl font-bold text-slate-100">{profile?.trial_credits || 0}</p>
          <p className="text-xs text-slate-500">Remaining trial credits</p>
        </motion.div>
      </div>

      {/* Admin/Manager Stats Section */}
      {(profile?.role === 'ADMIN' || profile?.role === 'MANAGER') && stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card p-6 border-l-4 border-l-indigo-500 relative overflow-hidden"
          >
            <div className="flex justify-between items-start relative z-10">
              <div>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Total Users</p>
                <h3 className="text-3xl font-bold text-slate-100">{stats.total_users}</h3>
              </div>
              <div className="bg-indigo-500/10 p-2 rounded-lg">
                <Users className="w-5 h-5 text-indigo-400" />
              </div>
            </div>
            <div className="absolute -right-2 -bottom-2 opacity-5">
              <Users className="w-20 h-20 text-indigo-400" />
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="glass-card p-6 border-l-4 border-l-amber-500 relative overflow-hidden"
          >
            <div className="flex justify-between items-start relative z-10">
              <div>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Active Automations</p>
                <h3 className="text-3xl font-bold text-slate-100">{stats.total_workflows}</h3>
              </div>
              <div className="bg-amber-500/10 p-2 rounded-lg">
                <BarChart3 className="w-5 h-5 text-amber-400" />
              </div>
            </div>
            <div className="absolute -right-2 -bottom-2 opacity-5">
              <BarChart3 className="w-20 h-20 text-amber-400" />
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="glass-card p-6 border-l-4 border-l-sky-500 relative overflow-hidden"
          >
            <div className="flex justify-between items-start relative z-10">
              <div>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Pending Requests</p>
                <h3 className="text-3xl font-bold text-slate-100">{stats.pending_requests}</h3>
              </div>
              <div className="bg-sky-500/10 p-2 rounded-lg">
                <Clock className="w-5 h-5 text-sky-400" />
              </div>
            </div>
            <div className="absolute -right-2 -bottom-2 opacity-5">
              <Clock className="w-20 h-20 text-sky-400" />
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="glass-card p-6 border-l-4 border-l-emerald-500 relative overflow-hidden"
          >
            <div className="flex justify-between items-start relative z-10">
              <div>
                <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Success Rate</p>
                <h3 className="text-3xl font-bold text-slate-100">{stats.success_rate}%</h3>
              </div>
              <div className="bg-emerald-500/10 p-2 rounded-lg">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
              </div>
            </div>
            <div className="absolute -right-2 -bottom-2 opacity-5">
              <TrendingUp className="w-20 h-20 text-emerald-400" />
            </div>
          </motion.div>
        </div>
      )}

      {/* Employee Actions Section */}
      {profile?.role === 'USER' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
          <motion.div 
            whileHover={{ y: -5 }}
            className="glass-card p-6 border-t-4 border-t-indigo-500"
          >
            <div className="bg-indigo-500/20 w-10 h-10 rounded-lg flex items-center justify-center mb-4 text-indigo-400">
              <Send className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-200 mb-2">Submit Requests</h3>
            <p className="text-sm text-slate-400">Easily create and submit purchase or leave requests for approval.</p>
          </motion.div>

          <motion.div 
            whileHover={{ y: -5 }}
            className="glass-card p-6 border-t-4 border-t-sky-500"
          >
            <div className="bg-sky-500/20 w-10 h-10 rounded-lg flex items-center justify-center mb-4 text-sky-400">
              <Activity className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-200 mb-2">Track Status Live</h3>
            <p className="text-sm text-slate-400">Monitor your request's journey through the automation pipeline in real-time.</p>
          </motion.div>

          <motion.div 
            whileHover={{ y: -5 }}
            className="glass-card p-6 border-t-4 border-t-emerald-500"
          >
            <div className="bg-emerald-500/20 w-10 h-10 rounded-lg flex items-center justify-center mb-4 text-emerald-400">
              <Bell className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-200 mb-2">Receive Notices</h3>
            <p className="text-sm text-slate-400">Get instant updates as soon as your request is approved or rejected.</p>
          </motion.div>

          <motion.div 
            whileHover={{ y: -5 }}
            className="glass-card p-6 border-t-4 border-t-amber-500"
          >
            <div className="bg-amber-500/20 w-10 h-10 rounded-lg flex items-center justify-center mb-4 text-amber-400">
              <FileSearch className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-200 mb-2">Decision Details</h3>
            <p className="text-sm text-slate-400">Review final decision details along with helpful AI-generated insights.</p>
          </motion.div>
        </div>
      )}

      {/* Manager Actions Section */}
      {(profile?.role === 'MANAGER' || profile?.role === 'ADMIN') && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
          <motion.div 
            whileHover={{ y: -5 }}
            className="glass-card p-6 border-t-4 border-t-indigo-500"
          >
            <div className="bg-indigo-500/20 w-10 h-10 rounded-lg flex items-center justify-center mb-4 text-indigo-400">
              <FileSearch className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-200 mb-2">Review Requests</h3>
            <p className="text-sm text-slate-400">Efficiently review employee submissions with all necessary context at your fingertips.</p>
          </motion.div>

          <motion.div 
            whileHover={{ y: -5 }}
            className="glass-card p-6 border-t-4 border-t-emerald-500"
          >
            <div className="bg-emerald-500/20 w-10 h-10 rounded-lg flex items-center justify-center mb-4 text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-200 mb-2">Approve / Reject</h3>
            <p className="text-sm text-slate-400">Make decisive actions on pending requests to keep the organizational workflow moving.</p>
          </motion.div>

          <motion.div 
            whileHover={{ y: -5 }}
            className="glass-card p-6 border-t-4 border-t-sky-500"
          >
            <div className="bg-sky-500/20 w-10 h-10 rounded-lg flex items-center justify-center mb-4 text-sky-400">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-200 mb-2">Assign Reviewers</h3>
            <p className="text-sm text-slate-400">Delegate specific requests to other qualified reviewers or specialists as needed.</p>
          </motion.div>

          <motion.div 
            whileHover={{ y: -5 }}
            className="glass-card p-6 border-t-4 border-t-amber-500"
          >
            <div className="bg-amber-500/20 w-10 h-10 rounded-lg flex items-center justify-center mb-4 text-amber-400">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-200 mb-2">AI Guidance</h3>
            <p className="text-sm text-slate-400">Leverage AI-generated risk scores and summaries to make informed, data-driven decisions.</p>
          </motion.div>
        </div>
      )}

      <div className="glass-card p-8 text-center bg-indigo-600/5 border-dashed border-indigo-500/20 mt-12">
        <h2 className="text-xl font-bold mb-2">
          {profile?.role === 'ADMIN' || profile?.role === 'MANAGER' ? 'Ready to review requests?' : 'Ready to automate?'}
        </h2>
        <p className="text-slate-400 mb-6 max-w-md mx-auto">
          {profile?.role === 'ADMIN' || profile?.role === 'MANAGER' 
            ? 'Head over to the workflows panel to review pending requests and utilize AI insights.' 
            : 'Access your dedicated workflow dashboard to manage all your requests in one place.'}
        </p>
        <Link to="/workflows" className="btn-primary inline-block">
          {profile?.role === 'ADMIN' || profile?.role === 'MANAGER' ? 'Review Workflows' : 'Go to Workflow Panel'}
        </Link>
      </div>
      </div>
    </div>
  );
};

export default Dashboard;
