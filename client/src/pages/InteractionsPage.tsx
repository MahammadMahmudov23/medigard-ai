import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { interactionsApi } from '../services/api';
import { InteractionBadge } from '../components/InteractionBadge';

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

export function InteractionsPage() {
  const { data, isLoading, refetch } = useQuery<InteractionReport>({
    queryKey: ['interactions-all'],
    queryFn: () => interactionsApi.all().then(r => r.data),
  });

  const significant = data?.interactions.filter(i => i.severity !== 'none') || [];
  const safe = data?.interactions.filter(i => i.severity === 'none') || [];

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <div className="bg-white border-b border-gray-100 px-6 py-4">
        <h1 className="text-2xl font-bold text-gray-900">Drug Safety Check</h1>
        <p className="text-gray-500 text-base mt-1">Interactions between your medications</p>
      </div>

      <div className="px-6 py-5">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="h-24 bg-gray-100 rounded-2xl animate-pulse" />)}
          </div>
        ) : (
          <>
            {data?.urgentAction && (
              <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-4 mb-5">
                <p className="text-red-700 font-bold text-lg">⚠️ Action Required</p>
                <p className="text-red-600 mt-1">{data.urgentAction}</p>
              </div>
            )}

            {data?.summary && (
              <div className={`rounded-2xl p-4 mb-5 ${significant.length > 0 ? 'bg-orange-50 border border-orange-200' : 'bg-green-50 border border-green-200'}`}>
                <p className={`text-lg font-semibold ${significant.length > 0 ? 'text-orange-700' : 'text-green-700'}`}>
                  {significant.length > 0 ? '⚠️ ' : '✓ '}{data.summary}
                </p>
              </div>
            )}

            {significant.length > 0 && (
              <div className="space-y-3 mb-5">
                <h2 className="text-xl font-bold text-gray-900">Interactions to Watch</h2>
                {significant.map((int, i) => (
                  <InteractionCard key={i} interaction={int} />
                ))}
              </div>
            )}

            {safe.length > 0 && (
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-gray-900">Safe Combinations</h2>
                {safe.map((int, i) => (
                  <div key={i} className="flex items-center justify-between card py-3">
                    <span className="text-gray-700 text-base">{int.drug1} + {int.drug2}</span>
                    <InteractionBadge severity="none" />
                  </div>
                ))}
              </div>
            )}

            {!data?.interactions?.length && (
              <div className="text-center py-12">
                <div className="text-5xl mb-4">✅</div>
                <p className="text-xl text-gray-600">Add at least 2 medications to check for interactions</p>
              </div>
            )}

            <button className="btn-outline mt-6" onClick={() => refetch()}>
              Refresh Check
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function InteractionCard({ interaction }: { interaction: Interaction }) {
  const [expanded, setExpanded] = React.useState(false);

  return (
    <div className="card border-2 border-orange-100">
      <button className="w-full text-left min-h-0" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-center justify-between">
          <div>
            <p className="font-bold text-gray-900 text-base">
              {interaction.drug1} + {interaction.drug2}
            </p>
            <p className="text-gray-600 text-sm mt-0.5">{interaction.effect}</p>
          </div>
          <div className="flex items-center gap-2">
            <InteractionBadge severity={interaction.severity} />
            <span className="text-gray-400">{expanded ? '▲' : '▼'}</span>
          </div>
        </div>
      </button>
      {expanded && (
        <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase">How it works</p>
            <p className="text-sm text-gray-700 mt-0.5">{interaction.mechanism}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase">What to do</p>
            <p className="text-sm text-blue-700 mt-0.5 font-medium">{interaction.recommendation}</p>
          </div>
        </div>
      )}
    </div>
  );
}
