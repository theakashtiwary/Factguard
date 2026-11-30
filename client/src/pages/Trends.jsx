import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { stats } from '../api.js';

const CHART_COLOR = '#4f46e5';
const GRID_COLOR = '#e5e7eb';
const AXIS = { fontSize: 12, fill: '#6b7280' };
const TOOLTIP_STYLE = { borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13 };

export default function Trends({ onNew }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    stats.get().then(setData).catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Loading...</p>;

  if (data.totalChecks === 0) {
    return (
      <>
        <div className="page-head"><h1>Trends</h1></div>
        <div className="card empty">
          <p>Trends appear once you have run a few checks.</p>
          <button type="button" className="btn btn-primary" onClick={onNew}>Run a check</button>
        </div>
      </>
    );
  }

  const worst = data.byModel[0];

  return (
    <>
      <div className="page-head">
        <h1>Trends</h1>
        {worst && (
          <p className="headline">
            <strong>{worst.model}</strong> hallucinates most ({worst.hallucinationRate}% of its claims are contradicted or unsupported).
          </p>
        )}
      </div>

      <div className="tiles">
        <StatTile label="Total checks" value={data.totalChecks} />
        <StatTile label="Total claims" value={data.totalClaims} />
        <StatTile label="Average groundedness" value={`${Math.round(data.avgScore)}`} hint="out of 100" />
        <StatTile label="Hallucination rate" value={`${data.hallucinationRate}%`} hint="of all claims" />
      </div>

      <div className="charts">
        <ChartCard title="Hallucination rate by model" hint="% of claims contradicted or unsupported">
          <RateBars data={data.byModel} nameKey="model" />
        </ChartCard>
        <ChartCard title="Hallucination rate by prompt type" hint="% of claims contradicted or unsupported">
          <RateBars data={data.byPromptType} nameKey="promptType" />
        </ChartCard>
        <ChartCard title="Average groundedness over time" hint="mean score per day, 0-100" wide>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={data.overTime} margin={{ top: 12, right: 16, bottom: 0, left: -16 }}>
              <CartesianGrid vertical={false} stroke={GRID_COLOR} />
              <XAxis dataKey="date" tick={AXIS} tickLine={false} axisLine={false} />
              <YAxis domain={[0, 100]} tick={AXIS} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => [Math.round(v), 'Avg groundedness']} />
              <Line
                isAnimationActive={false}
                type="monotone"
                dataKey="avgScore"
                stroke={CHART_COLOR}
                strokeWidth={2}
                dot={{ r: 4, fill: CHART_COLOR, stroke: '#fff', strokeWidth: 2 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </>
  );
}

function RateBars({ data, nameKey }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(160, data.length * 44)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 40, bottom: 0, left: 8 }}>
        <CartesianGrid horizontal={false} stroke={GRID_COLOR} />
        <XAxis type="number" domain={[0, 100]} tick={AXIS} tickLine={false} axisLine={false} unit="%" />
        <YAxis type="category" dataKey={nameKey} width={120} tick={AXIS} tickLine={false} axisLine={false} />
        <Tooltip
          cursor={{ fill: '#f3f4f6' }}
          contentStyle={TOOLTIP_STYLE}
          formatter={(v, _name, { payload }) => [`${v}% across ${payload.checks} check${payload.checks === 1 ? '' : 's'}`, 'Hallucination rate']}
        />
        <Bar
          isAnimationActive={false}
          dataKey="hallucinationRate"
          fill={CHART_COLOR}
          barSize={18}
          radius={[0, 4, 4, 0]}
          label={{ position: 'right', fontSize: 12, fill: '#374151', formatter: (v) => `${v}%` }}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

function StatTile({ label, value, hint }) {
  return (
    <div className="card tile">
      <span className="muted">{label}</span>
      <strong>{value}</strong>
      {hint && <span className="muted tile__hint">{hint}</span>}
    </div>
  );
}

function ChartCard({ title, hint, wide, children }) {
  return (
    <section className={`card chart ${wide ? 'chart--wide' : ''}`}>
      <h3>{title}</h3>
      <p className="muted">{hint}</p>
      {children}
    </section>
  );
}
