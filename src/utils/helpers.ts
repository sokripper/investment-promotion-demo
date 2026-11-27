import { DEMO_TODAY } from '../data/mockData';
import { IssueIndicator, IssueLog, IssueSubTask, ProjectIssue, ProjectRecord, UserRole } from '../types';

export function daysBetween(fromDateStr: string, toDateStr: string): number {
  const d1 = new Date(fromDateStr + 'T00:00:00');
  const d2 = new Date(toDateStr + 'T00:00:00');
  return Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
}

export type DeadlineState = 'overdue' | 'near' | 'normal' | 'closed' | 'unassigned';

export function getIssueDeadlineInfo(issue: ProjectIssue): {
  state: DeadlineState;
  label: string;
  daysDiff: number | null;
} {
  if (issue.status === '已闭环') {
    return { state: 'closed', label: '已办结归档', daysDiff: null };
  }
  if (!issue.deadline) {
    return { state: 'unassigned', label: '待设定时限', daysDiff: null };
  }
  const remaining = daysBetween(DEMO_TODAY, issue.deadline);
  if (remaining < 0) {
    return {
      state: 'overdue',
      label: `已超期 ${Math.abs(remaining)} 天`,
      daysDiff: remaining,
    };
  }
  if (remaining <= 3) {
    return {
      state: 'near',
      label: remaining === 0 ? '今日到期' : `临近超期（剩 ${remaining} 天）`,
      daysDiff: remaining,
    };
  }
  return {
    state: 'normal',
    label: `正常在办（剩 ${remaining} 天）`,
    daysDiff: remaining,
  };
}

/**
 * 依据项目关联的所有未闭环问题，动态计算项目的「问题标识」状态口径：
 * 正常推进 / 存在问题（黄）/ 问题超期（红）
 */
export function getProjectIssueIndicator(
  projectId: string,
  issues: ProjectIssue[]
): { indicator: IssueIndicator; activeCount: number; overdueCount: number } {
  const active = issues.filter(
    (i) => i.projectId === projectId && i.status !== '已闭环'
  );
  if (active.length === 0) {
    return { indicator: '正常推进', activeCount: 0, overdueCount: 0 };
  }
  const overdue = active.filter((i) => getIssueDeadlineInfo(i).state === 'overdue');
  if (overdue.length > 0) {
    return {
      indicator: '问题超期',
      activeCount: active.length,
      overdueCount: overdue.length,
    };
  }
  return {
    indicator: '存在问题',
    activeCount: active.length,
    overdueCount: 0,
  };
}

export function getNowTimestamp(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${DEMO_TODAY} ${hh}:${mm}`;
}

export function getVisibleProjects(
  projects: ProjectRecord[],
  issues: ProjectIssue[],
  role: UserRole,
  department: string
): ProjectRecord[] {
  if (role === 'admin' || role === 'leader') return projects;
  if (role === 'investment') {
    return projects.filter((p) => p.department === department);
  }
  // collaborator: 仅能查看与其在办/历史协同问题关联的项目
  const relatedProjectIds = new Set(
    issues.filter((i) => i.assignedDept === department).map((i) => i.projectId)
  );
  return projects.filter((p) => relatedProjectIds.has(p.id));
}

export function getVisibleIssues(
  issues: ProjectIssue[],
  role: UserRole,
  department: string
): ProjectIssue[] {
  if (role === 'admin' || role === 'leader') return issues;
  if (role === 'investment') {
    return issues.filter(
      (i) => i.reporterDept === department || i.projectDepartment === department
    );
  }
  return issues.filter((i) => i.assignedDept === department);
}

/**
 * 判断项目近期（近 7 天内）是否有新进展，用于领导/移动端高亮提示
 */
export function getProjectRecentProgressInfo(project: ProjectRecord): {
  isRecent: boolean;
  latestEntry?: ProjectRecord['timeline'][number];
  daysAgo: number;
} {
  if (!project.timeline || project.timeline.length === 0) {
    return { isRecent: false, daysAgo: 999 };
  }
  const sorted = [...project.timeline].sort((a, b) => (a.date > b.date ? -1 : 1));
  const latest = sorted[0];
  const diff = daysBetween(latest.date, DEMO_TODAY);
  return {
    isRecent: diff <= 7,
    latestEntry: latest,
    daysAgo: Math.max(0, diff),
  };
}

/**
 * 催办与流转留痕按时间倒序（最新记录置顶；同一分钟内按后写入置顶）
 */
export function sortIssueLogsNewestFirst(logs: IssueLog[]): IssueLog[] {
  return logs
    .map((log, idx) => ({ log, idx }))
    .sort((a, b) => {
      if (a.log.time !== b.log.time) {
        return a.log.time > b.log.time ? -1 : 1;
      }
      return b.idx - a.idx;
    })
    .map((item) => item.log);
}

/**
 * 协办子任务按派发时间倒序（最新派发置顶）
 */
export function sortSubTasksNewestFirst(subTasks: IssueSubTask[] = []): IssueSubTask[] {
  return subTasks
    .map((st, idx) => ({ st, idx }))
    .sort((a, b) => {
      if (a.st.createdAt !== b.st.createdAt) {
        return a.st.createdAt > b.st.createdAt ? -1 : 1;
      }
      return b.idx - a.idx;
    })
    .map((item) => item.st);
}

/**
 * 真正生成并下载带 UTF-8 BOM 的 CSV 表格（Excel 打开中文不乱码）
 */
export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
