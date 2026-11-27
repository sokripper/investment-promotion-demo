import React, { useMemo, useState } from 'react';
import { Calendar, Clock, Coins } from 'lucide-react';
import { DEMO_TODAY } from '../data/mockData';
import { ALL_PROJECT_STAGES, ProjectIssue, ProjectRecord, ProjectStage } from '../types';
import { getProjectIssueIndicator, getProjectRecentProgressInfo } from '../utils/helpers';
import { IssueIndicatorBadge, StageBadge } from './StatusBadges';

interface ProjectProgressViewsProps {
  projects: ProjectRecord[];
  issues: ProjectIssue[];
  mode: 'gantt' | 'swimlane';
  compact?: boolean;
  onSelectProject: (projectId: string) => void;
}

type TimeScale = 'year' | 'quarter' | 'month';

const SCALE_CONFIG: Record<
  TimeScale,
  {
    label: string;
    start: string;
    end: string;
    ticks: { label: string; date: string }[];
  }
> = {
  year: {
    label: '年度',
    start: '2026-04-01',
    end: '2028-10-01',
    ticks: [
      { label: '2026上半年', date: '2026-05-01' },
      { label: '2026下半年', date: '2026-10-01' },
      { label: '2027上半年', date: '2027-04-01' },
      { label: '2027下半年', date: '2027-10-01' },
      { label: '2028年', date: '2028-04-01' },
    ],
  },
  quarter: {
    label: '季度',
    start: '2026-05-01',
    end: '2028-06-01',
    ticks: [
      { label: '26Q2', date: '2026-05-15' },
      { label: '26Q4', date: '2026-10-15' },
      { label: '27Q2', date: '2027-04-15' },
      { label: '27Q4', date: '2027-10-15' },
      { label: '28Q2', date: '2028-04-15' },
    ],
  },
  month: {
    label: '月度',
    start: '2026-07-01',
    end: '2027-05-01',
    ticks: [
      { label: '26-08', date: '2026-08-01' },
      { label: '26-10', date: '2026-10-01' },
      { label: '26-12', date: '2026-12-01' },
      { label: '27-02', date: '2027-02-01' },
      { label: '27-04', date: '2027-04-01' },
    ],
  },
};

const STAGE_PROGRESS_RATIO: Record<ProjectStage, number> = {
  在谈: 0.16,
  签约: 0.34,
  开工: 0.52,
  施工: 0.72,
  投产: 0.88,
  政策兑现: 1.0,
};

export const ProjectProgressViews: React.FC<ProjectProgressViewsProps> = ({
  projects,
  issues,
  mode,
  compact = false,
  onSelectProject,
}) => {
  const [scale, setScale] = useState<TimeScale>('quarter');

  const cfg = SCALE_CONFIG[scale];
  const rangeStart = new Date(cfg.start + 'T00:00:00').getTime();
  const rangeEnd = new Date(cfg.end + 'T00:00:00').getTime();

  const dateToPercent = (dateStr: string): number => {
    const ts = new Date(dateStr + 'T00:00:00').getTime();
    if (Number.isNaN(ts)) return 0;
    const pct = ((ts - rangeStart) / (rangeEnd - rangeStart)) * 100;
    return Math.max(2, Math.min(98, pct));
  };

  const todayPct = dateToPercent(DEMO_TODAY);

  const sortedProjects = useMemo(() => {
    const rank = { 问题超期: 0, 存在问题: 1, 正常推进: 2 } as const;
    return [...projects].sort((a, b) => {
      const recA = getProjectRecentProgressInfo(a).isRecent ? 0 : 1;
      const recB = getProjectRecentProgressInfo(b).isRecent ? 0 : 1;
      if (recA !== recB) return recA - recB;
      const ra = rank[getProjectIssueIndicator(a.id, issues).indicator];
      const rb = rank[getProjectIssueIndicator(b.id, issues).indicator];
      if (ra !== rb) return ra - rb;
      return b.investmentAmount - a.investmentAmount;
    });
  }, [projects, issues]);

  if (mode === 'swimlane') {
    return (
      <div
        className={`overflow-x-auto pb-1 ${
          compact ? 'flex-1 min-h-0 overflow-y-auto' : ''
        }`}
      >
        <div className="grid grid-cols-6 gap-2.5 min-w-[1060px]">
          {ALL_PROJECT_STAGES.map((stage) => {
            const laneProjects = sortedProjects.filter((p) => p.stage === stage);
            const laneInvest = laneProjects
              .reduce((sum, p) => sum + p.investmentAmount, 0)
              .toFixed(1);

            return (
              <div
                key={stage}
                className="rounded-xl bg-slate-50/85 border border-slate-200/80 flex flex-col min-h-[210px]"
              >
                <div className="px-3 py-2 border-b border-slate-200/80 flex items-center justify-between bg-white/85 rounded-t-xl">
                  <div className="flex items-center gap-1.5">
                    <StageBadge stage={stage} />
                    <span className="text-xs font-bold text-slate-700">{laneProjects.length}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">{laneInvest}亿</span>
                </div>

                <div className="p-2 space-y-2 flex-1">
                  {laneProjects.length === 0 ? (
                    <div className="py-8 text-center text-[11px] text-slate-400">暂无项目</div>
                  ) : (
                    laneProjects.map((p) => {
                      const { indicator, activeCount } = getProjectIssueIndicator(p.id, issues);
                      const recent = getProjectRecentProgressInfo(p);
                      return (
                        <div
                          key={p.id}
                          onClick={() => onSelectProject(p.id)}
                          className={`bg-white rounded-lg border p-2.5 cursor-pointer hover:border-gov-400 hover:shadow-xs transition-all space-y-1.5 ${
                            indicator === '问题超期'
                              ? 'border-rose-200 border-l-2 border-l-rose-500'
                              : recent.isRecent
                              ? 'border-blue-200/90 border-l-2 border-l-gov-600'
                              : 'border-slate-200/90'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            {recent.isRecent ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-blue-50 text-gov-700 text-[10px] font-semibold">
                                <span className="w-1.5 h-1.5 rounded-full bg-gov-600" />
                                本周新进展
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400">{p.industryCategory || '工业'}</span>
                            )}
                            <span className="text-[11px] font-bold text-slate-800">{p.investmentAmount}亿</span>
                          </div>
                          <div className="text-xs font-semibold text-slate-900 leading-snug line-clamp-2">
                            {p.projectName}
                          </div>
                          {p.policyPayout?.applying && (
                            <div className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 font-medium flex items-center gap-1">
                              <Coins className="w-2.5 h-2.5 text-amber-600 shrink-0" />
                              申报兑现 {p.policyPayout.amountWan}万
                            </div>
                          )}
                          <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                            <IssueIndicatorBadge indicator={indicator} count={activeCount} />
                            <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
                              <Clock className="w-2.5 h-2.5" />
                              {recent.latestEntry ? recent.latestEntry.date.slice(5) : p.submittedAt.slice(5)}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-col space-y-2.5 ${compact ? 'flex-1 min-h-0' : ''}`}>
      {/* Legend + Time-Scale Selector (年度 / 季度 / 月度) */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[11px] text-slate-500 shrink-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-gov-600 inline-block" /> 本周新进展
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-white border-2 border-gov-600 inline-block" /> 里程碑打点
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" /> 预计开工
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-3 border-t border-dashed border-rose-500 inline-block" /> 今日 ({DEMO_TODAY.slice(5)})
          </span>
        </div>

        <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 text-[11px] shrink-0">
          {(['year', 'quarter', 'month'] as TimeScale[]).map((sc) => (
            <button
              key={sc}
              onClick={() => setScale(sc)}
              className={`px-2 py-0.5 rounded-md transition-colors ${
                scale === sc
                  ? 'bg-white text-gov-700 font-semibold shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {SCALE_CONFIG[sc].label}
            </button>
          ))}
        </div>
      </div>

      {/* Strictly Aligned Gantt Table with Frozen Left Column */}
      <div
        className={`rounded-xl border border-slate-200/80 overflow-hidden bg-white flex flex-col ${
          compact ? 'flex-1 min-h-0' : ''
        }`}
      >
        <div className={`overflow-x-auto ${compact ? 'flex-1 overflow-y-auto' : ''}`}>
          <div className="min-w-[840px] w-full">
            {/* Sticky Header */}
            <div className="sticky top-0 z-30 flex bg-slate-50 border-b border-slate-200 text-[11px] font-medium text-slate-500">
              <div className="sticky left-0 z-40 w-[285px] shrink-0 px-3.5 py-2 bg-slate-50 border-r border-slate-200 shadow-[2px_0_6px_-2px_rgba(15,23,42,0.08)]">
                项目名称 / 6阶段 / 增量标亮
              </div>
              <div className="w-[96px] shrink-0 px-2 py-2 bg-slate-50 border-r border-slate-200/70 text-center">
                预计开工
              </div>
              <div className="flex-1 min-w-[450px] relative py-2 px-3 bg-slate-50">
                <div className="relative h-4">
                  {cfg.ticks.map((t) => (
                    <span
                      key={t.label}
                      style={{ left: `${dateToPercent(t.date)}%` }}
                      className="absolute -translate-x-1/2 whitespace-nowrap text-[10px] text-slate-400 font-mono"
                    >
                      {t.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Project Rows */}
            <div className="divide-y divide-slate-100">
              {sortedProjects.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">当前筛选条件下暂无项目</div>
              ) : (
                sortedProjects.map((p) => {
                  const { indicator, activeCount } = getProjectIssueIndicator(p.id, issues);
                  const recent = getProjectRecentProgressInfo(p);
                  const startPct = dateToPercent(p.submittedAt);
                  const endPct = Math.max(startPct + 14, dateToPercent(p.expectedProductionDate));
                  const startWorkPct = dateToPercent(p.expectedStartDate);
                  const spanWidth = Math.min(98 - startPct, Math.max(12, endPct - startPct));

                  const ratio = STAGE_PROGRESS_RATIO[p.stage];
                  const barColor =
                    indicator === '问题超期'
                      ? 'bg-rose-500'
                      : indicator === '存在问题'
                      ? 'bg-amber-500'
                      : p.stage === '投产' || p.stage === '政策兑现'
                      ? 'bg-emerald-500'
                      : 'bg-gov-600';

                  return (
                    <div
                      key={p.id}
                      onClick={() => onSelectProject(p.id)}
                      className="group flex items-stretch hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      {/* Frozen Left Column */}
                      <div className="sticky left-0 z-20 w-[285px] shrink-0 px-3.5 py-2.5 bg-white group-hover:bg-slate-50 border-r border-slate-200/80 shadow-[2px_0_6px_-2px_rgba(15,23,42,0.06)] transition-colors min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900 truncate flex items-center gap-1.5">
                            {recent.isRecent && (
                              <span
                                title={`本周新进展：${recent.latestEntry?.title || ''}`}
                                className="w-2 h-2 rounded-full bg-gov-600 shrink-0 animate-pulse"
                              />
                            )}
                            <span className="truncate">{p.projectName}</span>
                          </span>
                          <span className="text-[11px] font-semibold text-slate-600 shrink-0">
                            {p.investmentAmount}亿
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <StageBadge stage={p.stage} />
                          {recent.isRecent && (
                            <span className="px-1.5 py-0.2 rounded bg-blue-50 text-gov-700 text-[10px] font-semibold">
                              本周更新
                            </span>
                          )}
                          <IssueIndicatorBadge indicator={indicator} count={activeCount} />
                        </div>
                      </div>

                      {/* Col 2: Expected Start */}
                      <div className="w-[96px] shrink-0 px-2 py-2.5 border-r border-slate-100 text-center flex flex-col justify-center">
                        <div className="text-xs font-mono font-medium text-slate-700">
                          {p.expectedStartDate.slice(0, 7)}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          投产 {p.expectedProductionDate.slice(2, 7)}
                        </div>
                      </div>

                      {/* Col 3: Scrollable Gantt Track with Milestone Dots */}
                      <div
                        className="flex-1 min-w-[450px] relative px-3 py-3.5 flex items-center"
                        title={
                          recent.latestEntry
                            ? `最新动态 [${recent.latestEntry.date}]：${recent.latestEntry.title}`
                            : `上报 ${p.submittedAt} → 预计投产 ${p.expectedProductionDate}`
                        }
                      >
                        {cfg.ticks.map((t) => (
                          <span
                            key={t.label}
                            style={{ left: `${dateToPercent(t.date)}%` }}
                            className="absolute top-0 bottom-0 w-px bg-slate-100 pointer-events-none"
                          />
                        ))}

                        <span
                          style={{ left: `${todayPct}%` }}
                          className="absolute top-0 bottom-0 border-l border-dashed border-rose-400/85 pointer-events-none z-10"
                        />

                        <div className="relative w-full h-5 flex items-center">
                          <div
                            style={{ left: `${startPct}%`, width: `${spanWidth}%` }}
                            className="absolute h-3 rounded-full bg-blue-100/90 border border-blue-200/80 overflow-hidden"
                          >
                            <div
                              style={{ width: `${ratio * 100}%` }}
                              className={`h-full rounded-full ${barColor} transition-all`}
                            />
                          </div>

                          {/* Milestone Dots along the track */}
                          {p.timeline.map((tl) => {
                            const mPct = dateToPercent(tl.date);
                            return (
                              <span
                                key={tl.id}
                                style={{ left: `${mPct}%` }}
                                title={`里程碑 [${tl.stage} · ${tl.date}]：${tl.title}`}
                                className="absolute -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white border-2 border-gov-600 z-10 shadow-2xs"
                              />
                            );
                          })}

                          {/* Expected Start Marker */}
                          <span
                            style={{ left: `${startWorkPct}%` }}
                            title={`预计开工节点：${p.expectedStartDate}`}
                            className="absolute -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-white z-20"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {!compact && (
        <div className="flex items-center justify-end gap-1.5 text-[11px] text-slate-400">
          <Calendar className="w-3 h-3" />
          <span>支持年度/季度/月度切换，悬停圆点查看各阶段里程碑节点，点击行进入项目二级详情页</span>
        </div>
      )}
    </div>
  );
};
