import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Loader2, Globe, MessageCircle, Code, Briefcase } from 'lucide-react';
import { motion } from 'framer-motion';

const Login = ({ login }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await api.post('/auth/login', { email, password });
      login(response.data.access_token, response.data.role);
      
      if (response.data.role === 'ADMIN') {
        navigate('/users');
      } else if (response.data.role === 'MANAGER') {
        navigate('/workflows');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to login. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[90vh] bg-[#f0f2f5] p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-[30px] shadow-2xl flex overflow-hidden max-w-[850px] w-full min-h-[480px]"
      >
        {/* Left Side: Sign In Form */}
        <div className="flex-[1.2] p-12 flex flex-col items-center justify-center bg-white">
          <h2 className="text-3xl font-bold text-[#333] mb-6">Sign In</h2>
          
          <div className="flex gap-3 mb-6">
            <SocialIcon icon={<Globe className="w-4 h-4" />} />
            <SocialIcon icon={<MessageCircle className="w-4 h-4" />} />
            <SocialIcon icon={<Code className="w-4 h-4" />} />
            <SocialIcon icon={<Briefcase className="w-4 h-4" />} />
          </div>

          <p className="text-xs text-[#666] mb-4">or use your email password</p>

          <form onSubmit={handleSubmit} className="w-full max-w-[320px] space-y-3">
            <input
              type="email"
              placeholder="Email"
              className="w-full bg-[#eee] border-none rounded-lg p-3 text-sm focus:ring-2 focus:ring-[#5c49b6] outline-none"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Password"
              className="w-full bg-[#eee] border-none rounded-lg p-3 text-sm focus:ring-2 focus:ring-[#5c49b6] outline-none"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <div className="text-center">
              <a href="#" className="text-xs text-[#333] hover:underline">Forget Your Password?</a>
            </div>

            {error && <p className="text-red-500 text-[10px] text-center">{error}</p>}

            <div className="flex justify-center pt-2">
              <button
                type="submit"
                disabled={loading}
                className="bg-[#512da8] text-white px-10 py-3 rounded-lg font-bold uppercase text-xs tracking-wider hover:bg-[#4527a0] transition-all flex items-center gap-2"
              >
                {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Sign In'}
              </button>
            </div>
          </form>

          <div className="md:hidden mt-6 text-sm text-[#666]">
            Don't have an account? <Link to="/signup" className="text-[#512da8] font-bold">Sign Up</Link>
          </div>
        </div>

        {/* Right Side: Welcome Panel (The Blue/Purple side) */}
        <div className="hidden md:flex flex-1 bg-gradient-to-br from-[#5c49b6] to-[#3e34a1] text-white p-12 flex-col items-center justify-center text-center rounded-l-[150px]">
          <h1 className="text-4xl font-bold mb-4">Hello, Friend!</h1>
          <p className="text-sm mb-8 opacity-90 max-w-[250px]">
            Register with your personal details to use all of site features
          </p>
          <Link 
            to="/signup" 
            className="border-2 border-white px-10 py-2 rounded-lg font-bold uppercase text-xs tracking-wider hover:bg-white hover:text-[#4d3db2] transition-all"
          >
            Sign Up
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

const SocialIcon = ({ icon }) => (
  <button className="w-10 h-10 border border-[#ddd] rounded-lg flex items-center justify-center text-[#333] hover:bg-[#f5f5f5] transition-colors">
    {icon}
  </button>
);

export default Login;
