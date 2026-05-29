import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Eye, UserPlus, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import toast from 'react-hot-toast';

const careApi = {
  generateCode: () => api.post('/care/generate-code'),
  join: (code: string) => api.post('/care/join', { code }),
  watching: () => api.get('/care/watching'),
  watchers: () => api.get('/care/watchers'),
  watch: (userId: number) => api.get(`/care/watch/${userId}`),
  remove: (id: number) => api.delete(`/care/${id}`),
};

type WatchData = {
  user: string;
  today: { total: number; taken: number; adherencePct: number };
  streak: number;
  schedule: Array<{ time_of_day: string; medication_name: string; dosage: string; status: string }>;
};

function WatchView({ userId, name, onClose }: { userId: number; name: string; onClose: () => void }) {
  const { data, isLoading } = useQuery<WatchData>({
    queryKey: ['watch', userId],
    queryFn: () => careApi.watch(userId).then(r => r.data),
    refetchInterval: 30000,
  });

  if (isLoading) return (
    <div style={{ padding: 24 }}>
      {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 52, borderRadius: 12, marginBottom: 8 }} />)}
    </div>
  );

  const { today, streak, schedule } = data!;
  const STATUS_ICON: Record<string, string> = { taken: '✅', skipped: '⏭', missed: '❌', pending: '⏳' };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 20, overflow: 'hidden', marginBottom: 16 }}
    >
      <div style={{ padding: '16px 18px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <p style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>Watching</p>
          <p style={{ fontFamily: 'Outfit, sans-serif', fontSize: 17, fontWeight: 700 }}>👤 {name}</p>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-tertiary)', fontSize: 14 }}>
          Close
        </button>
      </div>

      <div style={{ padding: '14px 18px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, borderBottom: '1px solid var(--border-subtle)' }}>
        <div style={{ background: 'var(--bg-elevated)', borderRadius: 12, padding: '10px 14px' }}>
          <p style={{ fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 4 }}>Today</p>
          <p style={{ fontFamily: 'Outfit, sans-serif', fontSize: 22, fontWeight: 700, color: 'var(--accent-primary)' }}>
            {today.taken}/{today.total}
          </p>
          <div style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.08)', marginTop: 6 }}>
            <div style={{ height: '100%', borderRadius: 2, background: 'var(--accent-primary)', width: `${today.adherencePct}%` }} />
          </div>
        </div>
        <div style={{ background: 'var(--bg-elevated)', borderRadius: 12, padding: '10px 14px' }}>
          <p style={{ fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 4 }}>Streak</p>
          <p style={{ fontFamily: 'Outfit, sans-serif', fontSize: 22, fontWeight: 700, color: '#FF8C42' }}>
            🔥 {streak} days
          </p>
        </div>
      </div>

      <div style={{ padding: '14px 18px' }}>
        {schedule.map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, paddingBottom: 10, borderBottom: i < schedule.length - 1 ? '1px solid var(--border-subtle)' : 'none', marginBottom: 10 }}>
            <span style={{ fontSize: 11, color: 'var(--text-tertiary)', fontFamily: 'monospace', width: 40 }}>{s.time_of_day}</span>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: 14, fontWeight: 600 }}>{s.medication_name}</p>
              <p style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>{s.dosage}</p>
            </div>
            <span style={{ fontSize: 18 }}>{STATUS_ICON[s.status] || '⏳'}</span>
          </div>
        ))}
        {!schedule.length && <p style={{ fontSize: 13, color: 'var(--text-tertiary)', textAlign: 'center', padding: '8px 0' }}>No doses scheduled today</p>}
      </div>
    </motion.div>
  );
}

export function CarePartnerPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [joinCode, setJoinCode] = useState('');
  const [generatedCode, setGeneratedCode] = useState<{ code: string; expires: string } | null>(null);
  const [watchingId, setWatchingId] = useState<number | null>(null);

  const { data: watching } = useQuery({
    queryKey: ['care-watching'],
    queryFn: () => careApi.watching().then(r => r.data as Array<{ id: number; user_id: number; name: string }>),
  });

  const { data: watchers } = useQuery({
    queryKey: ['care-watchers'],
    queryFn: () => careApi.watchers().then(r => r.data as Array<{ id: number; partner_id: number; name: string }>),
  });

  const generateMutation = useMutation({
    mutationFn: () => careApi.generateCode(),
    onSuccess: (r) => setGeneratedCode(r.data),
  });

  const joinMutation = useMutation({
    mutationFn: (code: string) => careApi.join(code),
    onSuccess: (r) => {
      toast.success(`Now watching ${r.data.watching.name}`);
      queryClient.invalidateQueries({ queryKey: ['care-watching'] });
      setJoinCode('');
    },
    onError: () => toast.error('Invalid or expired code'),
  });

  const removeMutation = useMutation({
    mutationFn: (id: number) => careApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['care-watching'] });
      queryClient.invalidateQueries({ queryKey: ['care-watchers'] });
    },
  });

  return (
    <div style={{ minHeight: '100svh', background: 'var(--bg-base)', paddingBottom: 80 }}>
      <div style={{ padding: '20px 20px 16px', display: 'flex', alignItems: 'center', gap: 12, borderBottom: '1px solid var(--border-subtle)' }}>
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate('/settings')}
          style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
          <ArrowLeft size={18} />
        </motion.button>
        <h1 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 20, fontWeight: 700 }}>Care Partners</h1>
      </div>

      <div style={{ padding: '16px' }}>

        {/* Generate code section */}
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 20, padding: '20px', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: 12, background: 'rgba(79,195,247,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Eye size={18} color="var(--accent-primary)" />
            </div>
            <div>
              <p style={{ fontSize: 15, fontWeight: 600 }}>Let someone watch your progress</p>
              <p style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>Generate a 6-digit code for a family member</p>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {generatedCode ? (
              <motion.div key="code" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                <div style={{
                  background: 'linear-gradient(135deg, rgba(124,106,247,0.15), rgba(79,195,247,0.1))',
                  border: '1px solid rgba(124,106,247,0.3)',
                  borderRadius: 14, padding: '16px', textAlign: 'center', marginBottom: 12,
                }}>
                  <p style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 6 }}>Share this code</p>
                  <p style={{ fontFamily: 'DM Mono, monospace', fontSize: 36, fontWeight: 700, letterSpacing: 8, color: 'var(--accent-primary)' }}>
                    {generatedCode.code}
                  </p>
                  <p style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 6 }}>
                    Expires in 24 hours
                  </p>
                </div>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => { navigator.clipboard.writeText(generatedCode.code); toast.success('Code copied!'); }}
                  style={{ width: '100%', padding: 12, borderRadius: 12, background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', cursor: 'pointer', color: 'var(--text-primary)', fontSize: 14, fontWeight: 600 }}
                >
                  Copy Code
                </motion.button>
              </motion.div>
            ) : (
              <motion.button
                key="generate"
                whileTap={{ scale: 0.97 }}
                onClick={() => generateMutation.mutate()}
                disabled={generateMutation.isPending}
                style={{
                  width: '100%', padding: 14, borderRadius: 12, border: 'none', cursor: 'pointer',
                  background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-mint))',
                  color: '#fff', fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: 15,
                }}
              >
                {generateMutation.isPending ? 'Generating...' : 'Generate Code'}
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Join with code */}
        <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 20, padding: '20px', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div style={{ width: 38, height: 38, borderRadius: 12, background: 'rgba(52,211,153,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <UserPlus size={18} color="var(--accent-mint)" />
            </div>
            <div>
              <p style={{ fontSize: 15, fontWeight: 600 }}>Watch someone's progress</p>
              <p style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>Enter their 6-digit code</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <input
              value={joinCode}
              onChange={e => setJoinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              onKeyDown={e => e.key === 'Enter' && joinCode.length === 6 && joinMutation.mutate(joinCode)}
              placeholder="000000"
              className="input-field"
              style={{ flex: 1, fontFamily: 'DM Mono, monospace', fontSize: 22, letterSpacing: 6, textAlign: 'center' }}
            />
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => joinMutation.mutate(joinCode)}
              disabled={joinCode.length !== 6 || joinMutation.isPending}
              style={{
                padding: '14px 20px', borderRadius: 12, border: 'none', cursor: 'pointer',
                background: joinCode.length === 6 ? 'var(--accent-mint)' : 'var(--bg-elevated)',
                color: joinCode.length === 6 ? '#fff' : 'var(--text-tertiary)',
                fontWeight: 700, fontSize: 15, transition: 'all 0.2s',
              }}
            >
              Join
            </motion.button>
          </div>
        </div>

        {/* Watching list */}
        {watching && watching.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-tertiary)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 10, paddingLeft: 4 }}>
              You're watching
            </p>
            {watching.map(w => (
              <div key={w.id}>
                <div style={{
                  background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 16,
                  padding: '14px 16px', marginBottom: 8,
                  display: 'flex', alignItems: 'center', gap: 12,
                }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-mint))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>👤</div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 15, fontWeight: 600 }}>{w.name}</p>
                  </div>
                  <motion.button whileTap={{ scale: 0.9 }}
                    onClick={() => setWatchingId(watchingId === w.user_id ? null : w.user_id)}
                    style={{ padding: '8px 14px', borderRadius: 10, border: '1px solid var(--accent-primary)', background: watchingId === w.user_id ? 'var(--accent-primary)' : 'transparent', color: watchingId === w.user_id ? '#fff' : 'var(--accent-primary)', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                    {watchingId === w.user_id ? 'Hide' : 'View'}
                  </motion.button>
                  <motion.button whileTap={{ scale: 0.9 }} onClick={() => removeMutation.mutate(w.id)}
                    style={{ padding: 8, borderRadius: 10, border: 'none', background: 'rgba(255,107,107,0.1)', cursor: 'pointer', color: 'var(--accent-coral)', display: 'flex' }}>
                    <Trash2 size={15} />
                  </motion.button>
                </div>
                <AnimatePresence>
                  {watchingId === w.user_id && (
                    <WatchView userId={w.user_id} name={w.name} onClose={() => setWatchingId(null)} />
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        )}

        {/* Watchers list */}
        {watchers && watchers.length > 0 && (
          <div>
            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-tertiary)', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 10, paddingLeft: 4 }}>
              Watching you
            </p>
            {watchers.map(w => (
              <div key={w.id} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 16, padding: '14px 16px', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 20 }}>👁</span>
                <p style={{ flex: 1, fontSize: 15, fontWeight: 600 }}>{w.name}</p>
                <motion.button whileTap={{ scale: 0.9 }} onClick={() => removeMutation.mutate(w.id)}
                  style={{ padding: 8, borderRadius: 10, border: 'none', background: 'rgba(255,107,107,0.1)', cursor: 'pointer', color: 'var(--accent-coral)', display: 'flex' }}>
                  <Trash2 size={15} />
                </motion.button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
