import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PINPad } from '../components/PINPad';
import { authApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

type Step = 'welcome' | 'name' | 'pin' | 'pin-confirm' | 'dob' | 'emergency';

export function SetupPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const [step, setStep] = useState<Step>('welcome');
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [dob, setDob] = useState('');
  const [emergency, setEmergency] = useState('');
  const [loading, setLoading] = useState(false);

  async function finish() {
    setLoading(true);
    try {
      const res = await authApi.register({ name, pin, date_of_birth: dob || undefined, emergency_contact: emergency || undefined });
      setAuth({ id: res.data.userId, name: res.data.name }, res.data.token);
      toast.success('Welcome to MediGuard AI!');
      navigate('/');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } }).response?.data?.error || 'Registration failed';
      toast.error(msg);
      setStep('name');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white flex flex-col">
      <div className="flex-1 p-6 flex flex-col">
        {step === 'welcome' && (
          <div className="flex flex-col items-center justify-center flex-1 gap-8">
            <div className="text-6xl">💊</div>
            <div className="text-center">
              <h1 className="text-3xl font-bold text-blue-800 mb-2">MediGuard AI</h1>
              <p className="text-lg text-gray-600">Your personal medication manager</p>
            </div>
            <div className="space-y-3 text-base text-gray-700 w-full max-w-sm">
              <div className="flex items-center gap-3"><span className="text-2xl">⏰</span><p>Get reminders for every pill</p></div>
              <div className="flex items-center gap-3"><span className="text-2xl">🔍</span><p>Check for drug interactions</p></div>
              <div className="flex items-center gap-3"><span className="text-2xl">📷</span><p>Scan prescriptions automatically</p></div>
            </div>
            <button className="btn-primary mt-4" onClick={() => setStep('name')}>
              Get Started
            </button>
          </div>
        )}

        {step === 'name' && (
          <div className="flex flex-col gap-6 flex-1">
            <button className="self-start text-blue-600 text-lg" onClick={() => setStep('welcome')}>← Back</button>
            <h2 className="text-2xl font-bold text-gray-900">What is your name?</h2>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Your full name"
              className="w-full border-2 border-gray-200 rounded-2xl px-4 py-4 text-xl focus:border-blue-500 focus:outline-none"
              autoFocus
            />
            <button
              className="btn-primary mt-auto"
              onClick={() => setStep('pin')}
              disabled={!name.trim()}
            >
              Continue
            </button>
          </div>
        )}

        {step === 'pin' && (
          <div className="flex flex-col gap-6 flex-1">
            <button className="self-start text-blue-600 text-lg" onClick={() => setStep('name')}>← Back</button>
            <h2 className="text-2xl font-bold text-gray-900">Create a 4-digit PIN</h2>
            <p className="text-gray-500">This keeps your health data private</p>
            <PINPad
              label="Enter 4-digit PIN"
              onComplete={(p) => { setPin(p); setStep('pin-confirm'); }}
            />
          </div>
        )}

        {step === 'pin-confirm' && (
          <div className="flex flex-col gap-6 flex-1">
            <button className="self-start text-blue-600 text-lg" onClick={() => setStep('pin')}>← Back</button>
            <h2 className="text-2xl font-bold text-gray-900">Confirm your PIN</h2>
            <PINPad
              label="Enter PIN again"
              onComplete={(p) => {
                if (p !== pin) {
                  toast.error('PINs do not match. Try again.');
                  setStep('pin');
                } else {
                  setStep('dob');
                }
              }}
            />
          </div>
        )}

        {step === 'dob' && (
          <div className="flex flex-col gap-6 flex-1">
            <button className="self-start text-blue-600 text-lg" onClick={() => setStep('pin')}>← Back</button>
            <h2 className="text-2xl font-bold text-gray-900">Date of Birth</h2>
            <p className="text-gray-500">Optional — helps doctors in emergencies</p>
            <input
              type="date"
              value={dob}
              onChange={e => setDob(e.target.value)}
              className="w-full border-2 border-gray-200 rounded-2xl px-4 py-4 text-xl focus:border-blue-500 focus:outline-none"
            />
            <div className="flex gap-3 mt-auto">
              <button className="btn-outline" onClick={() => setStep('emergency')}>Skip</button>
              <button className="btn-primary" onClick={() => setStep('emergency')}>Continue</button>
            </div>
          </div>
        )}

        {step === 'emergency' && (
          <div className="flex flex-col gap-6 flex-1">
            <button className="self-start text-blue-600 text-lg" onClick={() => setStep('dob')}>← Back</button>
            <h2 className="text-2xl font-bold text-gray-900">Emergency Contact</h2>
            <p className="text-gray-500">Name and phone number for emergencies</p>
            <textarea
              value={emergency}
              onChange={e => setEmergency(e.target.value)}
              placeholder="e.g. Jane Doe: +1 555-123-4567"
              className="w-full border-2 border-gray-200 rounded-2xl px-4 py-4 text-lg focus:border-blue-500 focus:outline-none h-28"
            />
            <div className="flex gap-3 mt-auto">
              <button className="btn-outline" onClick={finish} disabled={loading}>Skip</button>
              <button className="btn-primary" onClick={finish} disabled={loading}>
                {loading ? 'Setting up...' : 'Finish Setup'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
