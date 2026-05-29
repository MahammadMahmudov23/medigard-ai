import { useState, useEffect, useCallback } from 'react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
const ADMIN_KEY = 'qaygi_admin_password';

function adminApi(password: string) {
  return axios.create({
    baseURL: `${API_URL}/api/admin`,
    headers: { 'x-admin-password': password },
  });
}

const CHART_COLORS = ['#7C6AF7', '#4FC3F7', '#34D399', '#F59E0B', '#FF6B6B', '#A78BFA'];

// ── Login Screen ──────────────────────────────────────────────────────────────
function LoginScreen({ onLogin }: { onLogin: (pw: string) => void }) {
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!pw) return;
    setLoading(true); setError('');
    try {
      await adminApi(pw).post('/auth');
      localStorage.setItem(ADMIN_KEY, pw);
      onLogin(pw);
    } catch {
      setError('Wrong password');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: '100svh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: '#0A0E1A', padding: 24,
    }}>
      <div style={{
        width: '100%', maxWidth: 360,
        background: '#1a2235',
        border: '1px solid rgba(124,106,247,0.25)',
        borderRadius: 24, padding: '32px 28px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <p style={{ fontSize: 36 }}>💊</p>
          <h1 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 24, fontWeight: 700, color: '#F0F4FF', margin: '8px 0 4px' }}>
            Qayğı Admin
          </h1>
          <p style={{ fontSize: 14, color: '#8892A4' }}>Enter admin password to continue</p>
        </div>
        <input
          type="password"
          value={pw}
          onChange={e => setPw(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && submit()}
          placeholder="Password"
          style={{
            width: '100%', padding: '14px 16px', boxSizing: 'border-box',
            background: '#0A0E1A', border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 12, color: '#F0F4FF', fontSize: 15, outline: 'none',
            marginBottom: 12,
          }}
        />
        {error && <p style={{ color: '#FF6B6B', fontSize: 13, marginBottom: 10 }}>{error}</p>}
        <button
          onClick={submit}
          disabled={loading}
          style={{
            width: '100%', padding: 14,
            background: 'linear-gradient(135deg, #7C6AF7, #4FC3F7)',
            border: 'none', borderRadius: 12, color: '#fff',
            fontSize: 15, fontWeight: 600, cursor: 'pointer',
            opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? 'Checking...' : 'Sign In'}
        </button>
      </div>
    </div>
  );
}

// ── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ emoji, title, value, sub, color = '#7C6AF7' }: {
  emoji: string; title: string; value: string | number; sub?: string; color?: string;
}) {
  return (
    <div style={{
      background: '#1a2235', border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 16, padding: '18px 20px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <span style={{ fontSize: 20 }}>{emoji}</span>
        <span style={{ fontSize: 13, color: '#8892A4' }}>{title}</span>
      </div>
      <p style={{ fontFamily: 'Outfit, sans-serif', fontSize: 28, fontWeight: 700, color, margin: 0 }}>
        {value}
      </p>
      {sub && <p style={{ fontSize: 12, color: '#8892A4', marginTop: 4 }}>{sub}</p>}
    </div>
  );
}

// ── Custom Tooltip ────────────────────────────────────────────────────────────
function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#1a2235', border: '1px solid rgba(124,106,247,0.3)', borderRadius: 8, padding: '8px 12px' }}>
      <p style={{ color: '#8892A4', fontSize: 12, margin: '0 0 4px' }}>{label}</p>
      <p style={{ color: '#F0F4FF', fontWeight: 700, margin: 0 }}>{payload[0].value}</p>
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
function Dashboard({ password }: { password: string }) {
  const api = adminApi(password);
  const [stats, setStats] = useState<Record<string, number | null>>({});
  const [charts, setCharts] = useState<{
    registrations: Array<{ day: string; cnt: number }>;
    dau: Array<{ day: string; cnt: number }>;
    eventTypes: Array<{ event_type: string; cnt: number }>;
    languages: Array<{ lang: string; cnt: number }>;
  } | null>(null);
  const [ratings, setRatings] = useState<{
    ratings: Array<{ id: number; stars: number; comment: string; created_at: string; user_name: string; trigger: string }>;
    distribution: Array<{ stars: number; cnt: number }>;
    total: number;
  } | null>(null);
  const [users, setUsers] = useState<{
    users: Array<{ id: number; name: string; created_at: string; last_active: string; med_count: number; dose_count: number; rating: number | null }>;
    total: number;
  } | null>(null);
  const [search, setSearch] = useState('');
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [tab, setTab] = useState<'overview' | 'ratings' | 'users'>('overview');

  const loadAll = useCallback(async () => {
    try {
      const [s, c, r, u] = await Promise.all([
        api.get('/stats'),
        api.get('/charts'),
        api.get('/ratings'),
        api.get('/users'),
      ]);
      setStats(s.data);
      setCharts(c.data);
      setRatings(r.data);
      setUsers(u.data);
      setLastRefresh(new Date());
    } catch { /* silent */ }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);
  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(loadAll, 60000);
    return () => clearInterval(id);
  }, [autoRefresh, loadAll]);

  async function loadUsers() {
    try {
      const r = await api.get('/users', { params: { search } });
      setUsers(r.data);
    } catch { /* silent */ }
  }

  const ratingDistribution = [5,4,3,2,1].map(s => {
    const found = ratings?.distribution.find(d => d.stars === s);
    return { stars: s, cnt: found?.cnt || 0, pct: ratings?.total ? Math.round((found?.cnt || 0) * 100 / ratings.total) : 0 };
  });

  const S = {
    container: { minHeight: '100svh', background: '#0A0E1A', color: '#F0F4FF', fontFamily: 'DM Sans, sans-serif' },
    header: { background: '#111827', borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '16px 24px', display: 'flex' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const },
    inner: { maxWidth: 1200, margin: '0 auto', padding: '24px 16px' },
    grid2: { display: 'grid' as const, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 },
    grid4: { display: 'grid' as const, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 },
    card: { background: '#1a2235', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 16, padding: 20, marginBottom: 12 },
    label: { fontSize: 13, color: '#8892A4', marginBottom: 8 },
  };

  return (
    <div style={S.container}>
      {/* Header */}
      <div style={S.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 22 }}>💊</span>
          <h1 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 20, fontWeight: 700, color: '#F0F4FF', margin: 0 }}>
            Qayğı Admin
          </h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 12, color: '#8892A4' }}>
            {autoRefresh && <span style={{ color: '#34D399' }}>● Live · </span>}
            Updated {lastRefresh.toLocaleTimeString()}
          </span>
          <button
            onClick={() => setAutoRefresh(v => !v)}
            style={{ fontSize: 12, padding: '6px 12px', borderRadius: 8, background: autoRefresh ? 'rgba(52,211,153,0.15)' : 'rgba(255,255,255,0.06)', border: 'none', color: autoRefresh ? '#34D399' : '#8892A4', cursor: 'pointer' }}
          >
            {autoRefresh ? 'Auto-refresh ON' : 'Auto-refresh OFF'}
          </button>
          <button
            onClick={loadAll}
            style={{ fontSize: 12, padding: '6px 12px', borderRadius: 8, background: 'rgba(124,106,247,0.15)', border: '1px solid rgba(124,106,247,0.3)', color: '#9D8EF5', cursor: 'pointer' }}
          >
            Refresh
          </button>
          <button
            onClick={() => { localStorage.removeItem(ADMIN_KEY); window.location.reload(); }}
            style={{ fontSize: 12, padding: '6px 12px', borderRadius: 8, background: 'rgba(255,107,107,0.1)', border: 'none', color: '#FF8080', cursor: 'pointer' }}
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ background: '#111827', borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '0 24px', display: 'flex', gap: 4 }}>
        {(['overview', 'ratings', 'users'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '12px 16px', background: 'none', border: 'none', cursor: 'pointer',
            fontSize: 14, fontWeight: tab === t ? 600 : 400,
            color: tab === t ? '#7C6AF7' : '#8892A4',
            borderBottom: tab === t ? '2px solid #7C6AF7' : '2px solid transparent',
            textTransform: 'capitalize',
          }}>
            {t}
          </button>
        ))}
      </div>

      <div style={S.inner}>

        {tab === 'overview' && (
          <>
            {/* Stat cards */}
            <div style={{ ...S.grid4, marginBottom: 20 }}>
              <StatCard emoji="👥" title="Total Users" value={stats.totalUsers ?? '—'} sub={`+${stats.weeklyNewUsers ?? 0} this week`} color="#7C6AF7" />
              <StatCard emoji="📅" title="Active Today" value={stats.todayActive ?? '—'} sub={`${stats.yesterdayActive ?? 0} yesterday`} color="#4FC3F7" />
              <StatCard emoji="⭐" title="Avg Rating" value={stats.avgRating ? `${stats.avgRating} / 5` : '—'} sub={`${stats.ratingCount ?? 0} ratings`} color="#FFB74D" />
              <StatCard emoji="💊" title="Adherence" value={stats.adherencePct ? `${stats.adherencePct}%` : '—'} sub="taken this week" color="#34D399" />
            </div>

            {/* Charts row 1 */}
            {charts && (
              <div style={{ ...S.grid2, marginBottom: 20 }}>
                <div style={S.card}>
                  <p style={S.label}>New Registrations (30 days)</p>
                  <ResponsiveContainer width="100%" height={180}>
                    <LineChart data={charts.registrations}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="day" tick={{ fill: '#8892A4', fontSize: 10 }} tickFormatter={d => d.slice(5)} />
                      <YAxis tick={{ fill: '#8892A4', fontSize: 10 }} width={24} />
                      <Tooltip content={<ChartTooltip />} />
                      <Line type="monotone" dataKey="cnt" stroke="#7C6AF7" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div style={S.card}>
                  <p style={S.label}>Daily Active Users (14 days)</p>
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={charts.dau}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                      <XAxis dataKey="day" tick={{ fill: '#8892A4', fontSize: 10 }} tickFormatter={d => d.slice(5)} />
                      <YAxis tick={{ fill: '#8892A4', fontSize: 10 }} width={24} />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar dataKey="cnt" fill="#4FC3F7" radius={[4,4,0,0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Charts row 2 */}
            {charts && (
              <div style={{ ...S.grid2, marginBottom: 20 }}>
                <div style={S.card}>
                  <p style={S.label}>Feature Usage</p>
                  {charts.eventTypes.map((e, i) => (
                    <div key={e.event_type} style={{ marginBottom: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                        <span style={{ fontSize: 12, color: '#B0BAC9' }}>{e.event_type.replace(/_/g, ' ')}</span>
                        <span style={{ fontSize: 12, color: '#F0F4FF', fontWeight: 600 }}>{e.cnt}</span>
                      </div>
                      <div style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.06)' }}>
                        <div style={{
                          height: '100%', borderRadius: 2,
                          background: CHART_COLORS[i % CHART_COLORS.length],
                          width: `${Math.min(100, (e.cnt / (charts.eventTypes[0]?.cnt || 1)) * 100)}%`,
                        }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div style={S.card}>
                  <p style={S.label}>Language Distribution</p>
                  {charts.languages.length > 0 ? (
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie data={charts.languages} dataKey="cnt" nameKey="lang" cx="50%" cy="50%" outerRadius={70} label={({ lang, pct }) => `${lang} ${pct}%`}>
                          {charts.languages.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(value, name) => [value, name]} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p style={{ color: '#8892A4', fontSize: 13, marginTop: 40, textAlign: 'center' }}>No data yet</p>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {tab === 'ratings' && ratings && (
          <>
            <div style={{ ...S.grid2, marginBottom: 20 }}>
              <div style={S.card}>
                <p style={S.label}>Rating Distribution</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
                  <p style={{ fontFamily: 'Outfit, sans-serif', fontSize: 48, fontWeight: 700, color: '#FFB74D', margin: 0 }}>
                    {stats.avgRating ?? '—'}
                  </p>
                  <div>
                    <p style={{ fontSize: 20, margin: 0 }}>{'⭐'.repeat(Math.round(Number(stats.avgRating) || 0))}</p>
                    <p style={{ fontSize: 12, color: '#8892A4', marginTop: 4 }}>{ratings.total} ratings</p>
                  </div>
                </div>
                {ratingDistribution.map(row => (
                  <div key={row.stars} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <span style={{ fontSize: 12, color: '#8892A4', width: 20 }}>{row.stars}★</span>
                    <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.06)' }}>
                      <div style={{ height: '100%', borderRadius: 3, background: '#FFB74D', width: `${row.pct}%`, transition: 'width 0.4s' }} />
                    </div>
                    <span style={{ fontSize: 12, color: '#8892A4', width: 40, textAlign: 'right' }}>{row.cnt} ({row.pct}%)</span>
                  </div>
                ))}
              </div>
              <div style={S.card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <p style={{ ...S.label, margin: 0 }}>Export</p>
                  <a
                    href={`${API_URL}/api/admin/ratings/export`}
                    download="qaygi-ratings.csv"
                    onClick={e => { /* add header via XHR */ e.preventDefault(); window.open(`${API_URL}/api/admin/ratings/export?pw=${encodeURIComponent(localStorage.getItem(ADMIN_KEY) || '')}`, '_blank'); }}
                    style={{
                      padding: '8px 16px', borderRadius: 10,
                      background: 'rgba(52,211,153,0.15)', border: '1px solid rgba(52,211,153,0.3)',
                      color: '#34D399', fontSize: 13, textDecoration: 'none', cursor: 'pointer',
                    }}
                  >
                    ↓ Export CSV
                  </a>
                </div>
                <p style={{ fontSize: 13, color: '#8892A4' }}>Download all ratings with comments as a CSV file.</p>
              </div>
            </div>

            {/* Ratings table */}
            <div style={S.card}>
              <p style={S.label}>All Ratings ({ratings.total})</p>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                      {['Stars', 'Comment', 'Trigger', 'Date', 'User'].map(h => (
                        <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: '#8892A4', fontWeight: 500 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {ratings.ratings.map(r => (
                      <tr key={r.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '10px 12px' }}>{'⭐'.repeat(r.stars)}</td>
                        <td style={{ padding: '10px 12px', color: '#B0BAC9', maxWidth: 300 }}>{r.comment || <span style={{ color: '#8892A4' }}>—</span>}</td>
                        <td style={{ padding: '10px 12px', color: '#8892A4' }}>{r.trigger || '—'}</td>
                        <td style={{ padding: '10px 12px', color: '#8892A4', whiteSpace: 'nowrap' }}>{new Date(r.created_at).toLocaleDateString()}</td>
                        <td style={{ padding: '10px 12px', color: '#B0BAC9' }}>{r.user_name || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {tab === 'users' && users && (
          <div style={S.card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <p style={{ ...S.label, margin: 0 }}>Users ({users.total})</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && loadUsers()}
                  placeholder="Search by name..."
                  style={{
                    padding: '8px 12px', borderRadius: 8, background: '#0A0E1A',
                    border: '1px solid rgba(255,255,255,0.1)', color: '#F0F4FF', fontSize: 13, outline: 'none',
                  }}
                />
                <button
                  onClick={loadUsers}
                  style={{ padding: '8px 14px', borderRadius: 8, background: 'rgba(124,106,247,0.2)', border: '1px solid rgba(124,106,247,0.3)', color: '#9D8EF5', cursor: 'pointer', fontSize: 13 }}
                >
                  Search
                </button>
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    {['#', 'Name', 'Registered', 'Last Active', 'Meds', 'Doses', 'Rating'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: '#8892A4', fontWeight: 500 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.users.map((u, i) => (
                    <tr key={u.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <td style={{ padding: '10px 12px', color: '#8892A4' }}>{i + 1}</td>
                      <td style={{ padding: '10px 12px', color: '#F0F4FF', fontWeight: 500 }}>{u.name}</td>
                      <td style={{ padding: '10px 12px', color: '#8892A4' }}>{new Date(u.created_at).toLocaleDateString()}</td>
                      <td style={{ padding: '10px 12px', color: '#8892A4' }}>{u.last_active ? new Date(u.last_active).toLocaleDateString() : '—'}</td>
                      <td style={{ padding: '10px 12px', color: '#B0BAC9' }}>{u.med_count}</td>
                      <td style={{ padding: '10px 12px', color: '#B0BAC9' }}>{u.dose_count}</td>
                      <td style={{ padding: '10px 12px' }}>{u.rating ? '⭐'.repeat(u.rating) : <span style={{ color: '#8892A4' }}>—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────
export function AdminPage() {
  const saved = localStorage.getItem(ADMIN_KEY);
  const [password, setPassword] = useState<string | null>(saved);

  if (!password) return <LoginScreen onLogin={setPassword} />;
  return <Dashboard password={password} />;
}
