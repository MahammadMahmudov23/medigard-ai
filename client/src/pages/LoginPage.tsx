import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PINPad } from '../components/PINPad';
import { authApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

export function LoginPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [name, setName] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handlePin(pin: string) {
    setLoading(true);
    try {
      const res = await authApi.login({ name, pin });
      const { token, user } = res.data;
      setAuth(user, token);
      navigate('/');
    } catch {
      toast.error('Wrong name or PIN. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white flex flex-col p-6">
      <div className="text-center mt-12 mb-8">
        <div className="text-5xl mb-3">💊</div>
        <h1 className="text-2xl font-bold text-blue-800">MediGuard AI</h1>
      </div>

      {!showPin ? (
        <div className="flex flex-col gap-6">
          <h2 className="text-xl font-semibold text-gray-800">Welcome back</h2>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Your name"
            className="border-2 border-gray-200 rounded-2xl px-4 py-4 text-xl focus:border-blue-500 focus:outline-none"
            autoFocus
          />
          <button
            className="btn-primary"
            onClick={() => setShowPin(true)}
            disabled={!name.trim()}
          >
            Continue
          </button>
          <button
            className="text-blue-600 text-base underline text-center"
            onClick={() => navigate('/setup')}
          >
            New user? Set up account
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <button className="self-start text-blue-600 text-lg" onClick={() => setShowPin(false)}>← Back</button>
          <h2 className="text-xl font-semibold text-gray-800">Hello, {name}</h2>
          {loading ? (
            <div className="text-center text-gray-500 py-8">Signing in...</div>
          ) : (
            <PINPad label="Enter your PIN" onComplete={handlePin} />
          )}
        </div>
      )}
    </div>
  );
}
