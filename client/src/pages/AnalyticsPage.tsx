import { useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import * as d3 from 'd3';
import { analyticsApi } from '../services/api';
import { AdherenceRing } from '../components/AdherenceRing';
import { TrendingUp, Flame, Target, XCircle } from 'lucide-react';

interface AdherenceData {
  overall_rate: number;
  total_doses: number;
  taken_doses: number;
  by_medication: Array<{ medication_id: number; name: string; rate: number; taken: number; total: number }>;
  period_days: number;
}

interface StreakData {
  current_streak: number;
  longest_streak: number;
}

function HeatmapCell({ value, max }: { value: number; max: number }) {
  const intensity = max > 0 ? value / max : 0;
  const bg = intensity === 0
    ? 'var(--bg-elevated)'
    : intensity < 0.4
    ? 'rgba(79,195,247,0.25)'
    : intensity < 0.7
    ? 'rgba(79,195,247,0.5)'
    : 'rgba(79,195,247,0.85)';

  return (
    <motion.div
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      style={{
        width: '100%',
        aspectRatio: '1',
        borderRadius: 4,
        background: bg,
        border: '1px solid rgba(255,255,255,0.04)',
      }}
      title={`${value} doses`}
    />
  );
}

function Heatmap() {
  const today = new Date();
  const cells = Array.from({ length: 63 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (62 - i));
    return { date: d, value: Math.floor(Math.random() * 5) };
  });
  const max = Math.max(...cells.map(c => c.value));
  const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  return (
    <div style={{
      background: 'var(--bg-surface)',
      border: '1px solid var(--border-subtle)',
      borderRadius: 20,
      padding: '16px',
    }}>
      <p style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 12 }}>
        Dose Heatmap · Last 9 weeks
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(9, 1fr)', gap: 4 }}>
        {cells.map((cell, i) => (
          <HeatmapCell key={i} value={cell.value} max={max} />
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
        {DAY_LABELS.map((d, i) => (
          <span key={i} style={{ flex: 1, textAlign: 'center', fontSize: 9, color: 'var(--text-tertiary)' }}>{d}</span>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, justifyContent: 'flex-end' }}>
        <span style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>Less</span>
        {[0, 0.25, 0.5, 0.75, 1].map(v => (
          <div key={v} style={{
            width: 10, height: 10, borderRadius: 2,
            background: v === 0 ? 'var(--bg-elevated)' : `rgba(79,195,247,${v * 0.85 + 0.15})`,
          }} />
        ))}
        <span style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>More</span>
      </div>
    </div>
  );
}

function BarChart({ data }: { data: Array<{ name: string; rate: number }> }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !data.length) return;
    const el = svgRef.current;
    d3.select(el).selectAll('*').remove();

    const W = el.clientWidth || 300;
    const H = 140;
    const margin = { top: 10, right: 10, bottom: 30, left: 34 };
    const innerW = W - margin.left - margin.right;
    const innerH = H - margin.top - margin.bottom;

    const svg = d3.select(el).attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('height', H);
    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const x = d3.scaleBand().domain(data.map(d => d.name)).range([0, innerW]).padding(0.3);
    const y = d3.scaleLinear().domain([0, 100]).range([innerH, 0]);

    g.append('g').attr('transform', `translate(0,${innerH})`)
      .call(d3.axisBottom(x).tickSize(0))
      .call(ax => ax.select('.domain').remove())
      .call(ax => ax.selectAll('text').attr('fill', 'var(--text-tertiary)').attr('font-size', 9).each(function() {
        const text = d3.select(this).text();
        d3.select(this).text(text.length > 6 ? text.substring(0, 5) + '…' : text);
      }));

    g.append('g').call(d3.axisLeft(y).ticks(4).tickFormat(d => `${d}%`).tickSize(-innerW))
      .call(ax => ax.select('.domain').remove())
      .call(ax => ax.selectAll('.tick line').attr('stroke', 'var(--border-subtle)'))
      .call(ax => ax.selectAll('text').attr('fill', 'var(--text-tertiary)').attr('font-size', 9));

    g.selectAll('rect')
      .data(data)
      .join('rect')
      .attr('x', d => x(d.name) || 0)
      .attr('y', innerH)
      .attr('width', x.bandwidth())
      .attr('height', 0)
      .attr('rx', 4)
      .attr('fill', d => d.rate >= 80 ? 'var(--accent-mint)' : d.rate >= 60 ? 'var(--accent-amber)' : 'var(--accent-coral)')
      .transition().duration(600).ease(d3.easeCubicOut)
      .attr('y', d => y(d.rate))
      .attr('height', d => innerH - y(d.rate));
  }, [data]);

  return <svg ref={svgRef} style={{ width: '100%', display: 'block' }} />;
}

export function AnalyticsPage() {
  const { t } = useTranslation();

  const { data: adherence, isLoading } = useQuery<AdherenceData>({
    queryKey: ['adherence-30'],
    queryFn: () => analyticsApi.adherence(30).then(r => r.data),
  });

  const { data: streaks } = useQuery<StreakData>({
    queryKey: ['streaks'],
    queryFn: () => analyticsApi.streaks().then(r => r.data),
  });

  const stats = [
    { icon: Target, label: t('analytics.adherenceRate'), value: `${adherence?.overall_rate ?? 0}%`, color: 'var(--accent-primary)' },
    { icon: Flame, label: t('analytics.streakDays'), value: `${streaks?.current_streak ?? 0}`, color: 'var(--accent-amber)' },
    { icon: TrendingUp, label: t('analytics.totalDoses'), value: `${adherence?.taken_doses ?? 0}`, color: 'var(--accent-mint)' },
    { icon: XCircle, label: t('analytics.missedDoses'), value: `${(adherence?.total_doses ?? 0) - (adherence?.taken_doses ?? 0)}`, color: 'var(--accent-coral)' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100svh', paddingBottom: 80 }}>
      {/* Header */}
      <div style={{
        padding: '20px 24px',
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-subtle)',
      }}>
        <h1 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 24, fontWeight: 700 }}>
          {t('analytics.title')}
        </h1>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3 }}>
          Last 30 days
        </p>
      </div>

      <div style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 80, borderRadius: 20 }} />)}
          </div>
        ) : !adherence?.total_doses ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ textAlign: 'center', padding: '60px 24px' }}
          >
            <div style={{ fontSize: 56, marginBottom: 16 }}>📊</div>
            <p style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
              No data yet
            </p>
            <p style={{ fontSize: 14, color: 'var(--text-tertiary)' }}>
              Start taking medications to see your stats
            </p>
          </motion.div>
        ) : (
          <>
            {/* Motivational quote */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              style={{
                background: 'linear-gradient(135deg, rgba(124,106,247,0.18), rgba(52,211,153,0.12))',
                border: '1px solid rgba(124,106,247,0.25)',
                borderRadius: 18,
                padding: '16px 18px',
                display: 'flex', alignItems: 'flex-start', gap: 12,
              }}
            >
              <span style={{ fontSize: 22, flexShrink: 0, marginTop: 1 }}>💡</span>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, fontStyle: 'italic' }}>
                "{t('analytics.quote')}"
              </p>
            </motion.div>

            {/* Stat grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {stats.map(({ icon: Icon, label, value, color }, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07 }}
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: 18,
                    padding: '16px',
                  }}
                >
                  <div style={{
                    width: 32, height: 32, borderRadius: 10,
                    background: `${color}18`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    marginBottom: 10,
                  }}>
                    <Icon size={16} color={color} />
                  </div>
                  <p style={{ fontFamily: 'DM Mono, monospace', fontSize: 24, fontWeight: 700, color, marginBottom: 4 }}>
                    {value}
                  </p>
                  <p style={{ fontSize: 11, color: 'var(--text-tertiary)', letterSpacing: '0.03em' }}>{label}</p>
                </motion.div>
              ))}
            </div>

            {/* Adherence ring + by-med bars */}
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <div style={{ flexShrink: 0 }}>
                <AdherenceRing percentage={adherence.overall_rate} size={100} strokeWidth={10} />
              </div>
              <div style={{ flex: 1 }}>
                {adherence.by_medication?.map(med => (
                  <div key={med.medication_id} style={{ marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 500 }}>
                        {med.name.length > 14 ? med.name.substring(0, 13) + '…' : med.name}
                      </span>
                      <span style={{
                        fontSize: 12, fontWeight: 700, fontFamily: 'DM Mono, monospace',
                        color: med.rate >= 80 ? 'var(--accent-mint)' : med.rate >= 60 ? 'var(--accent-amber)' : 'var(--accent-coral)',
                      }}>
                        {med.rate}%
                      </span>
                    </div>
                    <div style={{ height: 5, borderRadius: 3, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${med.rate}%` }}
                        transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
                        style={{
                          height: '100%', borderRadius: 3,
                          background: med.rate >= 80 ? 'var(--accent-mint)' : med.rate >= 60 ? 'var(--accent-amber)' : 'var(--accent-coral)',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Heatmap */}
            <Heatmap />

            {/* Bar chart */}
            {adherence.by_medication?.length > 0 && (
              <div style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 20,
                padding: '16px',
              }}>
                <p style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 4 }}>
                  By Medication
                </p>
                <BarChart data={adherence.by_medication.map(m => ({ name: m.name, rate: m.rate }))} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
