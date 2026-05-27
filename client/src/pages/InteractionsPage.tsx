import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CheckCircle, ChevronDown, RefreshCw, Share2 } from 'lucide-react';
import * as d3 from 'd3';
import { interactionsApi } from '../services/api';

interface Interaction {
  drug1: string;
  drug2: string;
  severity: 'none' | 'mild' | 'moderate' | 'severe' | 'contraindicated';
  mechanism: string;
  effect: string;
  recommendation: string;
}

interface InteractionReport {
  interactions: Interaction[];
  summary: string;
  urgentAction?: string;
}

const SEVERITY_COLORS: Record<string, string> = {
  none: 'var(--accent-mint)',
  mild: '#A5D6A7',
  moderate: 'var(--accent-amber)',
  severe: 'var(--accent-coral)',
  contraindicated: '#FF1744',
};

interface D3Node extends d3.SimulationNodeDatum {
  id: string;
  index?: number;
}
interface D3Link extends d3.SimulationLinkDatum<D3Node> {
  severity: string;
}

function InteractionGraph({ interactions }: { interactions: Interaction[] }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !interactions.length) return;
    const el = svgRef.current;
    d3.select(el).selectAll('*').remove();

    const W = el.clientWidth || 320;
    const H = 220;

    const drugs = Array.from(new Set(interactions.flatMap(i => [i.drug1, i.drug2])));
    const nodes: D3Node[] = drugs.map(id => ({ id }));
    const links: D3Link[] = interactions.map(i => ({
      source: i.drug1,
      target: i.drug2,
      severity: i.severity,
    }));

    const svg = d3.select(el)
      .attr('viewBox', `0 0 ${W} ${H}`)
      .attr('width', '100%')
      .attr('height', H);

    const sim = d3.forceSimulation<D3Node>(nodes)
      .force('link', d3.forceLink<D3Node, D3Link>(links).id(d => d.id).distance(90))
      .force('charge', d3.forceManyBody().strength(-180))
      .force('center', d3.forceCenter(W / 2, H / 2))
      .force('collision', d3.forceCollide(36));

    const link = svg.append('g')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', d => SEVERITY_COLORS[d.severity] || '#4FC3F7')
      .attr('stroke-width', d => d.severity === 'contraindicated' ? 3 : d.severity === 'severe' ? 2.5 : 1.5)
      .attr('stroke-opacity', 0.7)
      .attr('stroke-dasharray', d => d.severity === 'none' ? '4,3' : 'none');

    const nodeG = svg.append('g')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .style('cursor', 'pointer');

    nodeG.append('circle')
      .attr('r', 22)
      .attr('fill', 'rgba(79,195,247,0.12)')
      .attr('stroke', 'var(--accent-primary)')
      .attr('stroke-width', 1.5);

    nodeG.append('text')
      .text(d => d.id.length > 8 ? d.id.substring(0, 7) + '…' : d.id)
      .attr('text-anchor', 'middle')
      .attr('dy', '0.35em')
      .attr('fill', 'var(--text-primary)')
      .attr('font-size', 10)
      .attr('font-family', 'DM Sans, sans-serif')
      .attr('font-weight', '600');

    sim.on('tick', () => {
      link
        .attr('x1', d => (d.source as D3Node).x!)
        .attr('y1', d => (d.source as D3Node).y!)
        .attr('x2', d => (d.target as D3Node).x!)
        .attr('y2', d => (d.target as D3Node).y!);

      nodeG.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    return () => { sim.stop(); };
  }, [interactions]);

  return (
    <div style={{
      background: 'var(--bg-surface)',
      border: '1px solid var(--border-subtle)',
      borderRadius: 20,
      padding: '16px 12px 12px',
      marginBottom: 20,
    }}>
      <p style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 10, paddingLeft: 4, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
        Interaction Network
      </p>
      <svg ref={svgRef} style={{ width: '100%', display: 'block' }} />
    </div>
  );
}

function InteractionCard({ interaction }: { interaction: Interaction }) {
  const [expanded, setExpanded] = useState(false);
  const { t } = useTranslation();
  const color = SEVERITY_COLORS[interaction.severity];

  return (
    <motion.div
      layout
      style={{
        background: 'var(--bg-surface)',
        border: `1px solid ${color}30`,
        borderRadius: 18,
        overflow: 'hidden',
        marginBottom: 10,
      }}
    >
      <button
        onClick={() => setExpanded(v => !v)}
        style={{
          width: '100%', textAlign: 'left',
          padding: '16px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: 'none', border: 'none', cursor: 'pointer',
        }}
      >
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
            {interaction.drug1} + {interaction.drug2}
          </p>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{interaction.effect}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, marginLeft: 12 }}>
          <span style={{
            padding: '4px 10px',
            borderRadius: 'var(--radius-pill)',
            background: `${color}15`,
            border: `1px solid ${color}40`,
            fontSize: 11, fontWeight: 700,
            color,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
          }}>
            {t(`interactions.severity.${interaction.severity}`)}
          </span>
          <motion.div animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.2 }}>
            <ChevronDown size={16} color="var(--text-tertiary)" />
          </motion.div>
        </div>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ overflow: 'hidden' }}
          >
            <div style={{
              padding: '0 16px 16px',
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: 14,
              display: 'flex', flexDirection: 'column', gap: 12,
            }}>
              <div>
                <p style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 4 }}>
                  Mechanism
                </p>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{interaction.mechanism}</p>
              </div>
              <div>
                <p style={{ fontSize: 11, color: 'var(--text-tertiary)', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 4 }}>
                  Recommendation
                </p>
                <p style={{ fontSize: 13, color: 'var(--accent-primary)', lineHeight: 1.5, fontWeight: 500 }}>{interaction.recommendation}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function InteractionsPage() {
  const { t } = useTranslation();
  const { data, isLoading, refetch, isFetching } = useQuery<InteractionReport>({
    queryKey: ['interactions-all'],
    queryFn: () => interactionsApi.all().then(r => r.data),
  });

  const significant = data?.interactions.filter(i => i.severity !== 'none') || [];
  const allInteractions = data?.interactions || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100svh', paddingBottom: 80 }}>
      {/* Header */}
      <div style={{
        padding: '20px 24px',
        background: 'var(--bg-surface)',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div>
          <h1 style={{ fontFamily: 'Outfit, sans-serif', fontSize: 24, fontWeight: 700 }}>
            {t('interactions.title')}
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3 }}>
            {t('interactions.subtitle')}
          </p>
        </div>
        <motion.button
          whileTap={{ scale: 0.9, rotate: 180 }}
          onClick={() => refetch()}
          style={{
            width: 40, height: 40, borderRadius: '50%',
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <RefreshCw size={16} color="var(--text-secondary)" />
        </motion.button>
      </div>

      <div style={{ flex: 1, padding: '16px' }}>
        {isLoading || isFetching ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1, 2, 3].map(i => (
              <div key={i} className="skeleton" style={{ height: 80, borderRadius: 18 }} />
            ))}
          </div>
        ) : !allInteractions.length ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ textAlign: 'center', padding: '60px 24px' }}
          >
            <div style={{ fontSize: 56, marginBottom: 16 }}>🔬</div>
            <p style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
              {t('interactions.noMeds')}
            </p>
            <p style={{ fontSize: 14, color: 'var(--text-tertiary)' }}>
              Add 2+ medications to see interaction analysis
            </p>
          </motion.div>
        ) : (
          <>
            {data?.urgentAction && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                style={{
                  background: 'rgba(255,107,107,0.12)',
                  border: '1px solid rgba(255,107,107,0.4)',
                  borderRadius: 18,
                  padding: '14px 16px',
                  marginBottom: 16,
                  display: 'flex', gap: 12, alignItems: 'flex-start',
                }}
              >
                <AlertTriangle size={20} color="var(--accent-coral)" style={{ flexShrink: 0, marginTop: 1 }} />
                <div>
                  <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--accent-coral)', marginBottom: 4 }}>
                    Action Required
                  </p>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {data.urgentAction}
                  </p>
                </div>
              </motion.div>
            )}

            {data?.summary && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{
                  background: significant.length > 0
                    ? 'rgba(255,183,77,0.1)'
                    : 'rgba(77,208,161,0.1)',
                  border: `1px solid ${significant.length > 0 ? 'rgba(255,183,77,0.3)' : 'rgba(77,208,161,0.3)'}`,
                  borderRadius: 16,
                  padding: '12px 16px',
                  marginBottom: 16,
                  display: 'flex', gap: 10, alignItems: 'center',
                }}
              >
                {significant.length > 0
                  ? <AlertTriangle size={16} color="var(--accent-amber)" />
                  : <CheckCircle size={16} color="var(--accent-mint)" />
                }
                <p style={{
                  fontSize: 14, fontWeight: 500,
                  color: significant.length > 0 ? 'var(--accent-amber)' : 'var(--accent-mint)',
                }}>
                  {data.summary}
                </p>
              </motion.div>
            )}

            {allInteractions.length > 1 && (
              <InteractionGraph interactions={allInteractions} />
            )}

            {significant.length > 0 && (
              <div style={{ marginBottom: 8 }}>
                <p style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 12, paddingLeft: 4 }}>
                  Interactions to Watch
                </p>
                {significant.map((int, i) => (
                  <InteractionCard key={i} interaction={int} />
                ))}
              </div>
            )}

            {allInteractions.filter(i => i.severity === 'none').length > 0 && (
              <div>
                <p style={{ fontSize: 12, color: 'var(--text-tertiary)', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 12, paddingLeft: 4 }}>
                  Safe Combinations
                </p>
                {allInteractions.filter(i => i.severity === 'none').map((int, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '12px 16px',
                      background: 'var(--bg-surface)',
                      border: '1px solid rgba(77,208,161,0.2)',
                      borderRadius: 14,
                      marginBottom: 8,
                    }}
                  >
                    <span style={{ fontSize: 14, color: 'var(--text-primary)' }}>
                      {int.drug1} + {int.drug2}
                    </span>
                    <span style={{
                      padding: '3px 10px', borderRadius: 'var(--radius-pill)',
                      background: 'rgba(77,208,161,0.15)',
                      border: '1px solid rgba(77,208,161,0.3)',
                      fontSize: 11, fontWeight: 600,
                      color: 'var(--accent-mint)',
                    }}>
                      {t('interactions.severity.none')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
