import React, { useMemo } from 'react';
import { Calendar, Clock } from 'lucide-react';
import { DEMO_TODAY } from '../data/mockData';
import { ProjectIssue, ProjectRecord, ProjectStage } from '../types';
import { getProjectIssueIndicator } from '../utils/helpers';
import { IssueIndicatorBadge, StageBadge } from './StatusBadges';

interface ProjectProgressViewsProps {
  projects: ProjectRecord[];
  issues: ProjectIssue[];
  mode: 'gantt' | 'swimlane';
  compact?: boolean;
  onSelectProject: (projectId: string) => void;
}

// 甘特图时间轴范围：2026-05-01 ~ 2028-09-01
const RANGE_START = new Date('2026-05-01T00:00:00').getTime();
const RANGE_END = new Date('2028-09-01T00:00:00').getTime();

function dateToPercent(dateStr: string): number {
  const ts = new Date(dateStr + 'T00:00:00').getTime();
  if (Number.isNaN(ts)) return 0;
  const pct = ((ts - RANGE_START) / (RANGE_END - RANGE_START)) * 100;
  return Math.max(2, Math.min(98, pct));
}

const STAGE_PROGRESS_RATIO: Record<ProjectStage, number> = {
  在谈: 0.16,
  签约: 0.34,
  开工: 0.52,
  施工: 0.70,
  投产: 0.88,
  政策兑现: 1.0,
};

const TIMELINE_TICKS = [
  { label: '26Q2', date: '2026-05-01' },
  { label: '26Q4', date: '2026-10-01' },
  { label: '27Q2', date: '2027-04-01' },
  { label: '27Q4', date: '2027-10-01' },
  { label: '28Q2', date: '2028-04-01' },
];

export const ProjectProgressViews: React.FC<ProjectProgressViewsProps> = ({
  projects,
  issues,
  mode,
  compact = false,
  onSelectProject,
}) => {
  const todayPct = useMemo(() => dateToPercent(DEMO_TODAY), []);

  const sortedProjects = useMemo(() => {
    const rank = { 问题超期: 0, 存在问题: 1, 正常推进: 2 } as const;
    return [...projects].sort((a, b) => {
      const ra = rank[getProjectIssueIndicator(a.id, issues).indicator];
      const rb = rank[getProjectIssueIndicator(b.id, issues).indicator];
      if (ra !== rb) return ra - rb;
      return b.investmentAmount - a.investmentAmount;
    });
  }, [projects, issues]);

  if (mode === 'swimlane') {
    const stages: ProjectStage[] = ['在谈', '签约', '开工', '施工', '投产', '政策兑现'];
    return (
      <div
        className={`grid grid-cols-1 ${
          compact ? 'md:grid-cols-3 flex-1 min-h-0 overflow-y-auto pr-0.5' : 'md:grid-cols-3 xl:grid-cols-6'
        } gap-2.5`}
      >
        {stages.map((stage) => {
          const laneProjects = sortedProjects.filter((p) => p.stage === stage);
          const laneInvest = laneProjects
            .reduce((sum, p) => sum + p.investmentAmount, 0)
            .toFixed(1);

          return (
            <div
              key={stage}
              className="rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-col min-h-[210px]"
            >
              <div className="px-3.5 py-2.5 border-b border-slate-200/80 flex items-center justify-between bg-white/70 rounded-t-xl">
                <div className="flex items-center gap-2">
                  <StageBadge stage={stage} />
                  <span className="text-xs font-bold text-slate-700">{laneProjects.length} 个</span>
                </div>
                <span className="text-[11px] font-semibold text-slate-500">{laneInvest} 亿元</span>
              </div>

              <div className="p-2.5 space-y-2 flex-1">
                {laneProjects.length === 0 ? (
                  <div className="py-8 text-center text-[11px] text-slate-400">暂无此阶段项目</div>
                ) : (
                  laneProjects.map((p) => {
                    const { indicator, activeCount } = getProjectIssueIndicator(p.id, issues);
                    const latestTl = p.timeline[p.timeline.length - 1];
                    return (
                      <div
                        key={p.id}
                        onClick={() => onSelectProject(p.id)}
                        className={`bg-white rounded-lg border p-3 cursor-pointer hover:border-gov-400 hover:shadow-xs transition-all space-y-2 ${
                          indicator === '问题超期'
                            ? 'border-rose-200 border-l-2 border-l-rose-500'
                            : 'border-slate-200/90'
                        }`}
                      >
                        <div className="text-xs font-semibold text-slate-900 leading-snug line-clamp-2">
                          {p.projectName}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span className="font-semibold text-slate-800">{p.investmentAmount} 亿元</span>
                          <span>预计 {p.expectedStartDate.slice(2, 7)} 开工</span>
                        </div>
                        <div className="flex items-center justify-between pt-1.5 border-t border-slate-100">
                          <IssueIndicatorBadge indicator={indicator} count={activeCount} />
                          <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
                            <Clock className="w-2.5 h-2.5" />
                            {latestTl ? latestTl.date.slice(5) : p.submittedAt.slice(5)}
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
    );
  }

  // Gantt Chart Mode（严格三列对齐 + 紧凑模式下固定高度表头吸顶内部滚动，不受数据量影响）
  const displayProjects = sortedProjects;

  return (
    <div className={`flex flex-col space-y-2.5 ${compact ? 'flex-1 min-h-0' : ''}`}>
      {/* Clean Wrapped Legend Row */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-slate-500 shrink-0">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2 rounded-xs bg-gov-600 inline-block" /> 已推进
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2 rounded-xs bg-blue-100 border border-blue-200 inline-block" /> 计划周期
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" /> 预计开工
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 border-t border-dashed border-rose-500 inline-block" /> 今日 ({DEMO_TODAY.slice(5)})
          </span>
        </div>
        <span className="text-slate-400 shrink-0">
          共 {displayProjects.length} 项 · 点击行查看详情
        </span>
      </div>

      {/* Strictly Aligned Gantt Table with Sticky Top Header + Frozen Left Column */}
      <div
        className={`rounded-xl border border-slate-200/80 overflow-hidden bg-white flex flex-col ${
          compact ? 'flex-1 min-h-0' : ''
        }`}
      >
        <div className={`overflow-x-auto ${compact ? 'flex-1 overflow-y-auto' : ''}`}>
          <div className="min-w-[820px] w-full">
            {/* Sticky Header Row */}
            <div className="sticky top-0 z-30 flex bg-slate-50 border-b border-slate-200 text-[11px] font-medium text-slate-500">
              <div className="sticky left-0 z-40 w-[265px] shrink-0 px-3.5 py-2 bg-slate-50 border-r border-slate-200 shadow-[2px_0_6px_-2px_rgba(15,23,42,0.08)]">
                项目名称 / 阶段 / 预警
              </div>
              <div className="w-[96px] shrink-0 px-2 py-2 bg-slate-50 border-r border-slate-200/70 text-center">
                预计开工
              </div>
              <div className="flex-1 min-w-[450px] relative py-2 px-3 bg-slate-50">
                <div className="relative h-4">
                  {TIMELINE_TICKS.map((t) => (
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
              {displayProjects.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">暂无项目进度数据</div>
              ) : (
                displayProjects.map((p) => {
                  const { indicator, activeCount } = getProjectIssueIndicator(p.id, issues);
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
                      : p.stage === '开工'
                      ? 'bg-emerald-500'
                      : 'bg-gov-600';

                  return (
                    <div
                      key={p.id}
                      onClick={() => onSelectProject(p.id)}
                      className="group flex items-stretch hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      {/* Frozen Left Column: Project Name / Stage / Alert */}
                      <div className="sticky left-0 z-20 w-[265px] shrink-0 px-3.5 py-2.5 bg-white group-hover:bg-slate-50 border-r border-slate-200/80 shadow-[2px_0_6px_-2px_rgba(15,23,42,0.06)] transition-colors min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900 truncate">
                            {p.projectName}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-600 shrink-0">
                            {p.investmentAmount}亿
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <StageBadge stage={p.stage} />
                          <IssueIndicatorBadge indicator={indicator} count={activeCount} />
                        </div>
                      </div>

                      {/* Col 2: Strictly Aligned Expected Start Date */}
                      <div className="w-[96px] shrink-0 px-2 py-2.5 border-r border-slate-100 text-center flex flex-col justify-center">
                        <div className="text-xs font-mono font-medium text-slate-700">
                          {p.expectedStartDate.slice(0, 7)}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          投产 {p.expectedProductionDate.slice(2, 7)}
                        </div>
                      </div>

                      {/* Col 3: Scrollable Pure Gantt Track */}
                      <div
                        className="flex-1 min-w-[450px] relative px-3 py-3.5 flex items-center"
                        title={`上报 ${p.submittedAt} → 预计开工 ${p.expectedStartDate} → 预计投产 ${p.expectedProductionDate}`}
                      >
                        {TIMELINE_TICKS.map((t) => (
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

                        <div className="relative w-full h-4">
                          <div
                            style={{ left: `${startPct}%`, width: `${spanWidth}%` }}
                            className="absolute top-0.5 h-3 rounded-full bg-blue-100/90 border border-blue-200/80 overflow-hidden"
                          >
                            <div
                              style={{ width: `${ratio * 100}%` }}
                              className={`h-full rounded-full ${barColor} transition-all`}
                            />
                          </div>

                          <span
                            style={{ left: `${startWorkPct}%` }}
                            className="absolute top-1 -translate-x-1/2 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white z-10"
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
          <span>周期条起止对应项目上报日期与预计投产时间，悬停轨道可查看精确节点</span>
        </div>
      )}
    </div>
  );
};
