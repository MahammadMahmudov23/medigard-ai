import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { PINPad } from '../components/PINPad';
import toast from 'react-hot-toast';

export function SettingsPage() {
  const navigate = useNavigate();
  const { user, clearAuth, isLargeText, isHighContrast, toggleLargeText, toggleHighContrast } = useAuthStore();
  const [changingPin, setChangingPin] = useState<'current' | 'new' | null>(null);
  const [currentPin, setCurrentPin] = useState('');

  const changePinMutation = useMutation({
    mutationFn: ({ current_pin, new_pin }: { current_pin: string; new_pin: string }) =>
      authApi.updateProfile({ current_pin, new_pin }),
    onSuccess: () => {
      toast.success('PIN changed successfully');
      setChangingPin(null);
      setCurrentPin('');
    },
    onError: () => toast.error('Failed to change PIN. Check current PIN.'),
  });

  function handleLogout() {
    if (window.confirm('Sign out of MediGuard AI?')) {
      clearAuth();
      navigate('/login');
    }
  }

  if (changingPin === 'current') {
    return (
      <div className="p-6 min-h-screen flex flex-col">
        <button className="self-start text-blue-600 text-lg mb-6" onClick={() => setChangingPin(null)}>← Cancel</button>
        <h2 className="text-2xl font-bold mb-4">Enter Current PIN</h2>
        <PINPad onComplete={(pin) => { setCurrentPin(pin); setChangingPin('new'); }} />
      </div>
    );
  }

  if (changingPin === 'new') {
    return (
      <div className="p-6 min-h-screen flex flex-col">
        <button className="self-start text-blue-600 text-lg mb-6" onClick={() => setChangingPin('current')}>← Back</button>
        <h2 className="text-2xl font-bold mb-4">Enter New PIN</h2>
        <PINPad
          label="New 4-digit PIN"
          onComplete={(newPin) => changePinMutation.mutate({ current_pin: currentPin, new_pin: newPin })}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="bg-white border-b border-gray-100 px-6 py-4">
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
      </div>

      <div className="px-6 py-5 space-y-5">
        {/* Profile */}
        <div className="card">
          <h2 className="text-lg font-bold text-gray-900 mb-3">Profile</h2>
          <div className="space-y-2 text-base">
            <div className="flex justify-between">
              <span className="text-gray-500">Name</span>
              <span className="font-medium">{user?.name}</span>
            </div>
            {user?.date_of_birth && (
              <div className="flex justify-between">
                <span className="text-gray-500">Date of Birth</span>
                <span className="font-medium">{user.date_of_birth}</span>
              </div>
            )}
            {user?.emergency_contact && (
              <div className="flex flex-col gap-1">
                <span className="text-gray-500">Emergency Contact</span>
                <span className="font-medium">{user.emergency_contact}</span>
              </div>
            )}
          </div>
        </div>

        {/* Accessibility */}
        <div className="card">
          <h2 className="text-lg font-bold text-gray-900 mb-3">Accessibility</h2>
          <div className="space-y-4">
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-base font-medium text-gray-800">Large Text</p>
                <p className="text-sm text-gray-500">Increase all text size by 20%</p>
              </div>
              <button
                onClick={toggleLargeText}
                className={`relative w-14 h-7 rounded-full transition-colors min-h-0 ${isLargeText ? 'bg-blue-600' : 'bg-gray-300'}`}
              >
                <span className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow transition-transform ${isLargeText ? 'translate-x-7' : 'translate-x-0.5'}`} />
              </button>
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <p className="text-base font-medium text-gray-800">High Contrast</p>
                <p className="text-sm text-gray-500">Darker text and borders</p>
              </div>
              <button
                onClick={toggleHighContrast}
                className={`relative w-14 h-7 rounded-full transition-colors min-h-0 ${isHighContrast ? 'bg-blue-600' : 'bg-gray-300'}`}
              >
                <span className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow transition-transform ${isHighContrast ? 'translate-x-7' : 'translate-x-0.5'}`} />
              </button>
            </label>
          </div>
        </div>

        {/* Emergency Info */}
        <button className="card w-full text-left" onClick={() => navigate('/emergency')}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-lg font-bold text-red-600">🆘 Emergency Info</p>
              <p className="text-sm text-gray-500">Quick access for emergencies</p>
            </div>
            <span className="text-gray-400 text-xl">›</span>
          </div>
        </button>

        {/* Security */}
        <div className="card">
          <h2 className="text-lg font-bold text-gray-900 mb-3">Security</h2>
          <button
            className="btn-outline text-base py-3"
            onClick={() => setChangingPin('current')}
          >
            Change PIN
          </button>
        </div>

        {/* About */}
        <div className="card text-center">
          <p className="text-3xl mb-1">💊</p>
          <p className="font-bold text-gray-900">MediGuard AI</p>
          <p className="text-gray-400 text-sm mt-0.5">Version 1.0.0</p>
          <p className="text-gray-400 text-xs mt-1">AI-powered medication management</p>
        </div>

        {/* Logout */}
        <button className="btn-danger" onClick={handleLogout}>
          Sign Out
        </button>
      </div>
    </div>
  );
}
