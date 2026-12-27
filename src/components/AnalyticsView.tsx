import { motion } from 'framer-motion';
import { AlertCircle, FolderKanban, RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppDispatch, useAppSelector } from '../store/hooks.ts';
import { fetchProjects, fetchStats } from '../store/projectsSlice.ts';
import { ASSET_FILE_TYPES, FILE_TYPE_LABELS, THEME_COLORS } from '../types/cloud.ts';
import { FILE_TYPE_VISUALS } from './FileTypeIcon.tsx';
import { ProgressBarLoader } from './ProgressBarLoader.tsx';

export function AnalyticsView({ onOpenNewProject }: { onOpenNewProject: () => void }) {
  const dispatch = useAppDispatch();
  const { items: projects, stats, statsLoading, statsError, loading } = useAppSelector(
    (state) => state.projects
  );
  const themeColor = useAppSelector((state) => state.ui.themeColor);
  const themeMode = useAppSelector((state) => state.ui.themeMode);
  const isDark = themeMode === 'dark';
  const palette = THEME_COLORS.find((c) => c.id === themeColor) ?? THEME_COLORS[2];
  const primaryHex = isDark ? palette.darkPrimary : palette.lightPrimary;
  const secondaryHex = isDark ? palette.darkSecondary : palette.lightSecondary;

  const gridColor = isDark ? 'rgba(226, 232, 240, 0.12)' : 'rgba(15, 23, 42, 0.08)';
  const tickColor = isDark ? '#cbd5e1' : '#475569';
  const tooltipStyle = {
    borderRadius: '12px',
    border: isDark ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(15,23,42,0.1)',
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    color: isDark ? '#f8fafc' : '#0f172a',
    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.18)',
    fontSize: '12px',
  };

  const handleRefresh = () => {
    dispatch(fetchStats());
    dispatch(fetchProjects());
  };

  const byTypeData = ASSET_FILE_TYPES.map((type) => ({
    type,
    name: FILE_TYPE_VISUALS[type].shortLabel,
    fullName: FILE_TYPE_LABELS[type],
    count: stats?.byType?.[type] ?? 0,
    color: FILE_TYPE_VISUALS[type].color,
  }));

  const pieData = byTypeData.filter((item) => item.count > 0);
  const projectBarData = [...projects]
    .sort((a, b) => b.assetCount - a.assetCount)
    .slice(0, 10)
    .map((p) => ({
      name: p.projectLabel.length > 18 ? `${p.projectLabel.slice(0, 16)}…` : p.projectLabel,
      fullLabel: p.projectLabel,
      assetCount: p.assetCount,
    }));

  const totalProjects = stats?.totalProjects ?? projects.length;
  const totalAssets = stats?.totalAssets ?? 0;
  const totalChunkRows = stats?.totalChunkRows ?? 0;
  const avgChunks = totalAssets > 0 ? (totalChunkRows / totalAssets).toFixed(2) : '0.00';

  const storageBalanceData = [
    { name: 'Folders', count: totalProjects, color: primaryHex },
    { name: 'Assets', count: totalAssets, color: secondaryHex },
    { name: 'Chunk rows', count: totalChunkRows, color: isDark ? '#94a3b8' : '#64748b' },
  ];

  const isLoading = (statsLoading || loading) && !stats;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-7xl mx-auto space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Storage Analytics
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Live project, asset, and sheet chunk totals from Personal Cloud DataStore.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={statsLoading}
          className="btn btn-sm glass-panel text-slate-700 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium rounded-none normal-case h-9 px-3.5"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh metrics</span>
        </button>
      </div>

      {statsLoading && <ProgressBarLoader label="Refreshing storage analytics..." compact />}

      {statsError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 rounded-2xl border border-red-300/60 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{statsError}</span>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="btn btn-xs glass-subtle text-red-700 dark:text-red-300 normal-case"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Total Folders', value: totalProjects, helper: 'Active folders' },
          { label: 'Total Assets', value: totalAssets, helper: 'Unique files stored' },
          { label: 'Chunk Rows', value: totalChunkRows, helper: 'Total datastore rows' },
          { label: 'Avg Chunks / Asset', value: avgChunks, helper: 'Sheet row density' },
        ].map((metric) => (
          <div
            key={metric.label}
            className="glass-panel rounded-2xl p-5 flex flex-col justify-between"
          >
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {metric.label}
            </span>
            {isLoading ? (
              <div className="mt-3">
                <ProgressBarLoader compact />
              </div>
            ) : (
              <span className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white tabular-nums mt-2">
                {metric.value}
              </span>
            )}
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
              {metric.helper}
            </span>
          </div>
        ))}
      </div>

      {!isLoading && projects.length === 0 && totalAssets === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <FolderKanban className="w-10 h-10 text-slate-400 mx-auto mb-3" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            No datastore activity yet
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-md mx-auto">
            Create your first project and upload files to visualize asset distribution and chunk
            growth across your cloud drive.
          </p>
          <button
            type="button"
            onClick={onOpenNewProject}
            className="btn btn-sm mt-5 accent-gradient-btn rounded-none normal-case px-4 h-9"
          >
            New folder
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 glass-panel rounded-2xl p-6 flex flex-col">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Assets by file type
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Share of stored assets across categories
                </p>
              </div>

              {isLoading ? (
                <div className="h-64 flex items-center px-6">
                  <ProgressBarLoader label="Loading distribution..." />
                </div>
              ) : pieData.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                  Upload assets to populate category shares.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="count"
                        nameKey="fullName"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={90}
                        paddingAngle={2}
                        strokeWidth={1}
                        stroke={isDark ? '#0f172a' : '#ffffff'}
                      >
                        {pieData.map((entry) => (
                          <Cell key={entry.type} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => [`${value} assets`, 'Count']}
                        contentStyle={tooltipStyle}
                        itemStyle={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="mt-4 pt-4 border-t border-slate-900/8 dark:border-white/10 grid grid-cols-2 sm:grid-cols-3 gap-y-2 gap-x-4">
                {byTypeData.map((item) => (
                  <div key={item.type} className="flex items-center justify-between text-xs gap-2">
                    <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-mono font-medium text-slate-900 dark:text-white tabular-nums">
                      {item.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 glass-panel rounded-2xl p-6 flex flex-col">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Assets per project
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Top projects ranked by unique asset count
                </p>
              </div>

              {isLoading ? (
                <div className="h-72 flex items-center px-6">
                  <ProgressBarLoader label="Loading project totals..." />
                </div>
              ) : projectBarData.length === 0 ? (
                <div className="h-72 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                  No projects available yet.
                </div>
              ) : (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={projectBarData}
                      margin={{ top: 8, right: 16, left: -12, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 12, fill: tickColor }}
                        axisLine={{ stroke: gridColor }}
                        tickLine={false}
                        interval={0}
                        angle={projectBarData.length > 5 ? -20 : 0}
                        textAnchor={projectBarData.length > 5 ? 'end' : 'middle'}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 12, fill: tickColor }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(value) => [`${value} assets`, 'Assets']}
                        labelFormatter={(_label, payload) =>
                          (payload?.[0]?.payload as { fullLabel?: string })?.fullLabel ?? ''
                        }
                        cursor={{ fill: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)' }}
                        contentStyle={tooltipStyle}
                        itemStyle={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                      />
                      <Bar dataKey="assetCount" fill={primaryHex} radius={[8, 8, 0, 0]} maxBarSize={48} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 glass-panel rounded-2xl p-6">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Category volume
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Exact asset counts across supported file types
                </p>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={byTypeData}
                    margin={{ top: 8, right: 16, left: -12, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12, fill: tickColor }}
                      axisLine={{ stroke: gridColor }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: tickColor }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value) => [`${value} assets`, 'Total']}
                      cursor={{ fill: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)' }}
                      contentStyle={tooltipStyle}
                      itemStyle={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                    />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={48}>
                      {byTypeData.map((entry) => (
                        <Cell key={entry.type} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 glass-panel rounded-2xl p-6">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Datastore footprint
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Comparison of projects, assets, and chunk rows
                </p>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={storageBalanceData}
                    layout="vertical"
                    margin={{ top: 4, right: 20, left: 16, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: tickColor }}
                      axisLine={{ stroke: gridColor }}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={80}
                      tick={{ fontSize: 12, fill: tickColor }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value) => [`${value}`, 'Count']}
                      cursor={{ fill: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.05)' }}
                      contentStyle={tooltipStyle}
                      itemStyle={{ color: isDark ? '#f8fafc' : '#0f172a' }}
                    />
                    <Bar dataKey="count" radius={[0, 8, 8, 0]} barSize={28}>
                      {storageBalanceData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
}
