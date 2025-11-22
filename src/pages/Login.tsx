import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, LogIn, Eye, EyeOff, GraduationCap, User, BookOpen, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import type { UserRole } from '../types';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login, resetPassword } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.error('Please enter both email and password');
      return;
    }
    
    setIsLoading(true);

    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate('/');
    } catch (error) {
      console.error('Login error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!email.trim()) {
      toast.error('Please enter your email address');
      return;
    }

    try {
      await resetPassword(email);
    } catch (error) {
      console.error('Reset password error:', error);
    }
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-indigo-50 via-white to-purple-50 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-indigo-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000"></div>
      </div>

      {/* Left Side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-indigo-600 to-purple-700 p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-pattern opacity-10"></div>
        <div className="relative z-10 flex flex-col justify-between w-full">
          {/* Logo and Institution Name */}
          <div className="space-y-6 animate-fade-in-up">
            <div className="flex items-center space-x-4">
              <img 
                src="/bit-logo.png" 
                alt="BIT Bangalore" 
                className="w-20 h-20 object-contain bg-white rounded-lg p-2 shadow-lg"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <div>
                <h1 className="text-white text-2xl font-bold">Bangalore Institute of Technology</h1>
                <p className="text-indigo-200 text-sm">Technology for Prosperity</p>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="space-y-8 animate-fade-in-up animation-delay-200">
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <BookOpen className="w-8 h-8 text-white" />
                <h2 className="text-4xl font-bold text-white">
                  Welcome to<br/>
                  <span className="text-5xl bg-clip-text text-transparent bg-gradient-to-r from-yellow-200 to-pink-200">
                    StudyMate
                  </span>
                </h2>
              </div>
              <p className="text-indigo-100 text-lg leading-relaxed">
                Your intelligent companion for academic excellence. Track progress, manage tasks, and collaborate with teachers seamlessly.
              </p>
            </div>

            {/* Features */}
            <div className="space-y-4">
              <div className="flex items-center space-x-3 text-white">
                <Sparkles className="w-5 h-5 text-yellow-300" />
                <span>AI-Powered Study Assistant</span>
              </div>
              <div className="flex items-center space-x-3 text-white">
                <Sparkles className="w-5 h-5 text-yellow-300" />
                <span>Real-time Chat with Teachers</span>
              </div>
              <div className="flex items-center space-x-3 text-white">
                <Sparkles className="w-5 h-5 text-yellow-300" />
                <span>Smart Analytics & Progress Tracking</span>
              </div>
            </div>
          </div>

          {/* Bottom Quote */}
          <div className="animate-fade-in-up animation-delay-400">
            <blockquote className="text-indigo-200 italic border-l-4 border-yellow-300 pl-4">
              "Education is the most powerful weapon which you can use to change the world."
              <footer className="text-indigo-300 text-sm mt-2">— Nelson Mandela</footer>
            </blockquote>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 relative z-10">
        <div className="w-full max-w-md space-y-8 animate-fade-in-up animation-delay-600">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center space-y-4">
            <img 
              src="/bit-logo.png" 
              alt="BIT Bangalore" 
              className="w-16 h-16 mx-auto object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">StudyMate</h1>
              <p className="text-gray-600 text-sm">BIT Bangalore</p>
            </div>
          </div>

          {/* Form Card */}
          <div className="bg-white/80 backdrop-blur-lg rounded-2xl shadow-2xl p-8 space-y-6 border border-white/20">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                Welcome Back!
              </h2>
              <p className="text-gray-600">
                Sign in to continue your journey
              </p>
            </div>

            <form className="space-y-6" onSubmit={handleSubmit}>
              {/* Role Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  I am a:
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setRole('student')}
                    className={`group relative flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all duration-300 transform hover:scale-105 ${
                      role === 'student'
                        ? 'border-indigo-600 bg-gradient-to-br from-indigo-50 to-purple-50 shadow-lg'
                        : 'border-gray-200 bg-white hover:border-indigo-300 hover:shadow-md'
                    }`}
                  >
                    <div className={`p-3 rounded-full mb-2 transition-colors ${
                      role === 'student' ? 'bg-indigo-600' : 'bg-gray-100 group-hover:bg-indigo-50'
                    }`}>
                      <GraduationCap className={`h-6 w-6 ${
                        role === 'student' ? 'text-white' : 'text-gray-600 group-hover:text-indigo-600'
                      }`} />
                    </div>
                    <span className={`font-semibold ${
                      role === 'student' ? 'text-indigo-700' : 'text-gray-700'
                    }`}>Student</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('teacher')}
                    className={`group relative flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all duration-300 transform hover:scale-105 ${
                      role === 'teacher'
                        ? 'border-indigo-600 bg-gradient-to-br from-indigo-50 to-purple-50 shadow-lg'
                        : 'border-gray-200 bg-white hover:border-indigo-300 hover:shadow-md'
                    }`}
                  >
                    <div className={`p-3 rounded-full mb-2 transition-colors ${
                      role === 'teacher' ? 'bg-indigo-600' : 'bg-gray-100 group-hover:bg-indigo-50'
                    }`}>
                      <User className={`h-6 w-6 ${
                        role === 'teacher' ? 'text-white' : 'text-gray-600 group-hover:text-indigo-600'
                      }`} />
                    </div>
                    <span className={`font-semibold ${
                      role === 'teacher' ? 'text-indigo-700' : 'text-gray-700'
                    }`}>Teacher</span>
                  </button>
                </div>
              </div>

              {/* Email Input */}
              <div className="space-y-2">
                <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                  Email Address
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="h-5 w-5 text-gray-400 group-focus-within:text-indigo-600 transition-colors" />
                  </div>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 bg-gray-50 hover:bg-white"
                    placeholder="your.email@bit-bangalore.edu.in"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-2">
                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                  Password
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-gray-400 group-focus-within:text-indigo-600 transition-colors" />
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-10 pr-10 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 bg-gray-50 hover:bg-white"
                    placeholder="Enter your password"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center hover:scale-110 transition-transform"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5 text-gray-400 hover:text-indigo-600" />
                    ) : (
                      <Eye className="h-5 w-5 text-gray-400 hover:text-indigo-600" />
                    )}
                  </button>
                </div>
              </div>

              {/* Forgot Password */}
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={handleResetPassword}
                  className="text-sm font-medium text-indigo-600 hover:text-indigo-500 transition-colors"
                >
                  Forgot password?
                </button>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="group relative w-full flex justify-center items-center py-3 px-4 border border-transparent text-sm font-semibold rounded-xl text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg hover:shadow-xl"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Signing in...
                  </>
                ) : (
                  <>
                    <LogIn className="w-5 h-5 mr-2" />
                    Sign in
                  </>
                )}
              </button>
            </form>

            {/* Sign Up Link */}
            <div className="text-center">
              <p className="text-sm text-gray-600">
                Don't have an account?{' '}
                <Link 
                  to="/signup" 
                  className="font-semibold text-indigo-600 hover:text-indigo-500 transition-colors"
                >
                  Create Account
                </Link>
              </p>
            </div>
          </div>

          {/* Footer */}
          <p className="text-center text-xs text-gray-500">
            © 2025 BIT Bangalore. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}