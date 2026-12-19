import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const CATEGORY_COLORS = {
  transportation: '#34D399',
  electricity: '#10B981',
  fuel: '#6EE7B7',
  waste: '#A7F3D0',
};

export function EmissionsTrendChart({ data }) {
  return (
    <div
      className="h-72 w-full"
      role="img"
      aria-label="Emissions trend over time chart"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="ecoTrendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#34d399" stopOpacity={0.45} />
              <stop offset="95%" stopColor="#34d399" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
          <XAxis
            dataKey="period"
            tick={{ fontSize: 12, fill: '#a7f3d0' }}
            axisLine={{ stroke: 'rgba(255,255,255,0.2)' }}
          />
          <YAxis
            tick={{ fontSize: 12, fill: '#a7f3d0' }}
            axisLine={{ stroke: 'rgba(255,255,255,0.2)' }}
            unit=" kg"
          />
          <Tooltip
            formatter={(value) => [`${value} kg CO₂e`, 'Emissions']}
            contentStyle={{
              backgroundColor: '#031d0f',
              borderRadius: '12px',
              borderColor: 'rgba(255,255,255,0.2)',
              color: '#ecfdf5',
              fontSize: '12px',
            }}
            itemStyle={{ color: '#6ee7b7' }}
            labelStyle={{ color: '#ffffff', fontWeight: 600 }}
          />
          <Area
            type="monotone"
            dataKey="emissionsKgCO2e"
            name="Emissions (kg CO₂e)"
            stroke="#34d399"
            strokeWidth={2.5}
            fill="url(#ecoTrendFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryBreakdownChart({ data }) {
  return (
    <div
      className="h-72 w-full"
      role="img"
      aria-label="Emissions breakdown by category chart"
    >
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="emissionsKgCO2e"
            nameKey="category"
            cx="50%"
            cy="46%"
            innerRadius={56}
            outerRadius={88}
            paddingAngle={3}
          >
            {data.map((entry) => (
              <Cell
                key={entry.category}
                fill={CATEGORY_COLORS[entry.category] || '#059669'}
              />
            ))}
          </Pie>
          <Tooltip
            formatter={(value, name, props) => [
              `${value} kg CO₂e (${props.payload.sharePercent}%)`,
              String(name).charAt(0).toUpperCase() + String(name).slice(1),
            ]}
            contentStyle={{
              backgroundColor: '#031d0f',
              borderRadius: '12px',
              borderColor: 'rgba(255,255,255,0.2)',
              color: '#ecfdf5',
              fontSize: '12px',
            }}
            itemStyle={{ color: '#6ee7b7' }}
          />
          <Legend
            formatter={(value) => (
              <span style={{ color: '#ecfdf5' }}>
                {String(value).charAt(0).toUpperCase() + String(value).slice(1)}
              </span>
            )}
            wrapperStyle={{ fontSize: '12px' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
