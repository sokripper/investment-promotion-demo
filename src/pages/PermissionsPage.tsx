import React, { useState } from 'react';
import { Check, Lock, Shield, Sliders } from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { ROLE_PROFILES } from '../data/mockData';
import { UserRole } from '../types';

const MATRIX: {
  module: string;
  feature: string;
  leader: string;
  admin: string;
  investment: string;
  collaborator: string;
}[] = [
  {
    module: '大数据线索平台（独立）',
    feature: '外部线索筛选、多源画像与定向推送',
    leader: '自动屏蔽',
    admin: '全区统筹推送',
    investment: '仅推送至本局',
    collaborator: '—',
  },
  {
    module: '全区项目全流程平台',
    feature: '工作台「本周新进展」高亮与 6 阶段甘特/泳道',
    leader: '全区极简总览',
    admin: '全区读写统筹',
    investment: '本单位范围',
    collaborator: '—（已屏蔽）',
  },
  {
    module: '全区项目全流程平台',
    feature: '招商主体一季度目标考核与内部线索分配',
    leader: '全区查看',
    admin: '评估并分配实施',
    investment: '提交内部线索',
    collaborator: '—（已屏蔽）',
  },
  {
    module: '全区项目全流程平台',
    feature: '项目入库审核 / 选址定位实景 / 政策兑现资金',
    leader: '全区查看',
    admin: '审核 + 全区管理',
    investment: '填报 + 拍图传进展',
    collaborator: '—（已屏蔽）',
  },
  {
    module: '问题与子任务督办',
    feature: '拆分单个脱敏子任务流转与定向催办',
    leader: '督导催办 + 拆子任务',
    admin: '分派 + 催办 + 拆子任务',
    investment: '登记卡点 + 核验',
    collaborator: '—',
  },
  {
    module: '保密协办子任务单',
    feature: '查看脱敏地块/技术参数并提交办理回执',
    leader: '查看汇总',
    admin: '查看汇总与确认',
    investment: '查看汇总与确认',
    collaborator: '仅见本局子任务',
  },
  {
    module: '正式表格导出',
    feature: '开会一键导出 4 套标准政务正式表（导出即发）',
    leader: '全区导出',
    admin: '全区导出',
    investment: '仅本单位导出',
    collaborator: '—',
  },
];

export const PermissionsPage: React.FC = () => {
  const { role, setRole, showToast } = useDemo();

  const [deptConfig, setDeptConfig] = useState([
    { dept: '新能源产业招商一局', leads: true, report: true, payout: true, exportTable: true },
    { dept: '高新东区街道办', leads: false, report: true, payout: false, exportTable: true },
    { dept: '区产投平台公司', leads: true, report: true, payout: true, exportTable: true },
    { dept: '区自然资源和规划局（协同）', leads: false, report: false, payout: false, exportTable: false },
  ]);

  const togglePerm = (idx: number, field: 'leads' | 'report' | 'payout' | 'exportTable') => {
    setDeptConfig((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: !row[field] } : row))
    );
    showToast('部门模块权限配置已实时生效');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Shield className="w-4 h-4 text-gov-600" />
          账号分级授权与保密隔离配置
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          实行“双平台物理隔离 + 协同单位单子任务脱敏授权 + 管理员按部门动态配权”，点击角色卡片即可立即切换体验
        </p>
      </div>

      {/* 4 Role Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {(['leader', 'admin', 'investment', 'collaborator'] as UserRole[]).map((rKey) => {
          const p = ROLE_PROFILES[rKey];
          const isActive = role === rKey;
          return (
            <div
              key={rKey}
              onClick={() => setRole(rKey)}
              className={`rounded-xl border p-4 cursor-pointer transition-all ${
                isActive
                  ? 'border-gov-600 bg-gov-50/50 ring-2 ring-gov-500/20'
                  : 'border-slate-200 bg-white hover:border-gov-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    rKey === 'collaborator'
                      ? 'bg-slate-900 text-amber-300'
                      : 'bg-gov-100 text-gov-800'
                  }`}
                >
                  {p.badge}
                </span>
                {isActive && (
                  <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-0.5">
                    <Check className="w-3.5 h-3.5" /> 当前
                  </span>
                )}
              </div>
              <h3 className="text-sm font-bold text-slate-900 mt-2.5">{p.department}</h3>
              <div className="text-xs text-slate-500 mt-0.5">
                {p.name}（{p.title}）
              </div>
              <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">{p.description}</p>
            </div>
          );
        })}
      </div>

      {/* Confidentiality Highlight */}
      <div className="rounded-xl bg-slate-900 text-slate-100 p-4 flex items-start gap-3 text-xs">
        <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <div className="font-bold text-white">核心保密原则：协同职能局只收「单条脱敏子任务」，不看项目全流程</div>
          <p className="text-slate-300 mt-0.5">
            当投促中心或区领导催办卡点、需要自规/住建/环保/供电等职能局配合时，系统仅向其推送单条协办子任务单（含地块坐标与办理所需水电气参数），项目真实投资协议、政策兑现金额及其他部门进度全面屏蔽。
          </p>
        </div>
      </div>

      {/* 4-Role Matrix Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">所属平台 / 模块</th>
                <th className="py-3 px-4">功能与数据权限项</th>
                <th className="py-3 px-3 text-center">区领导</th>
                <th className="py-3 px-3 text-center">投促中心（统筹）</th>
                <th className="py-3 px-3 text-center">招商部门（填报）</th>
                <th className="py-3 px-3 text-center">协同单位（单任务）</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {MATRIX.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4 font-medium text-slate-500">{row.module}</td>
                  <td className="py-3 px-4 font-semibold text-slate-800">{row.feature}</td>
                  <td className="py-3 px-3 text-center">
                    <span
                      className={`inline-block px-2 py-0.5 rounded font-medium ${
                        row.leader.includes('屏蔽')
                          ? 'bg-slate-100 text-slate-400'
                          : 'bg-indigo-50 text-indigo-800'
                      }`}
                    >
                      {row.leader}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-medium">
                      {row.admin}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className="inline-block px-2 py-0.5 rounded bg-blue-50 text-gov-800 font-medium">
                      {row.investment}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center">
                    {row.collaborator === '—' || row.collaborator.includes('屏蔽') ? (
                      <span className="text-slate-400 text-[11px]">{row.collaborator}</span>
                    ) : (
                      <span className="inline-block px-2 py-0.5 rounded bg-amber-50 text-amber-900 font-semibold">
                        {row.collaborator}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dynamic Configurable Department Permissions (Recording 2 [10:08]) */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-gov-600" />
              管理员可动态调配的部门模块权限（示意）
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              支持区投促中心管理员按需为各街道、产业办、平台公司及协同局委办开关具体功能模块
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                <th className="py-2.5 px-3 font-semibold">部门 / 主体单位</th>
                <th className="py-2.5 px-3 text-center font-semibold">外部大数据线索</th>
                <th className="py-2.5 px-3 text-center font-semibold">项目上报与进展</th>
                <th className="py-2.5 px-3 text-center font-semibold">政策兑现申报</th>
                <th className="py-2.5 px-3 text-center font-semibold">正式会议表导出</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {deptConfig.map((row, idx) => (
                <tr key={row.dept}>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">{row.dept}</td>
                  {(['leads', 'report', 'payout', 'exportTable'] as const).map((field) => (
                    <td key={field} className="py-2.5 px-3 text-center">
                      <button
                        onClick={() => togglePerm(idx, field)}
                        className={`inline-flex items-center justify-center w-10 h-5 rounded-full transition-colors ${
                          row[field] ? 'bg-gov-600' : 'bg-slate-200'
                        }`}
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-full bg-white shadow transition-transform ${
                            row[field] ? 'translate-x-2' : '-translate-x-2'
                          }`}
                        />
                      </button>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
