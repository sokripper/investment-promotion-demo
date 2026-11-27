import React from 'react';
import { Check, Minus, Shield } from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { ROLE_PROFILES } from '../data/mockData';
import { UserRole } from '../types';

const MATRIX: {
  module: string;
  feature: string;
  admin: string;
  investment: string;
  collaborator: string;
}[] = [
  {
    module: '信息推送平台',
    feature: '潜在线索池查看与多源画像分析',
    admin: '全区线索',
    investment: '推送至本部门',
    collaborator: '—',
  },
  {
    module: '信息推送平台',
    feature: '推送潜在企业至招商部门',
    admin: '允许',
    investment: '—',
    collaborator: '—',
  },
  {
    module: '信息推送平台',
    feature: '记录跟进结果 / 一键转在谈项目',
    admin: '允许',
    investment: '允许',
    collaborator: '—',
  },
  {
    module: '全流程管理',
    feature: '在谈项目上报（企查查联动 + 地图打点）',
    admin: '允许',
    investment: '允许（本部门）',
    collaborator: '—',
  },
  {
    module: '全流程管理',
    feature: '项目审核入库 / 填写驳回理由退回',
    admin: '专属权限',
    investment: '仅修改驳回件',
    collaborator: '—',
  },
  {
    module: '全流程管理',
    feature: '项目库查看与追加时间轴进展',
    admin: '全区读写',
    investment: '本部门读写',
    collaborator: '关联项目只读',
  },
  {
    module: '问题协同督办',
    feature: '登记落地卡点 / 分派单位 / 一键催办',
    admin: '登记+分派+催办',
    investment: '仅登记卡点',
    collaborator: '—',
  },
  {
    module: '问题协同督办',
    feature: '在线反馈办理情况（文字+附件）',
    admin: '查看全程',
    investment: '查看全程',
    collaborator: '专属办理反馈',
  },
  {
    module: '问题协同督办',
    feature: '确认已解决闭环 / 追问 / 升级协调',
    admin: '允许',
    investment: '提交人确认',
    collaborator: '—',
  },
  {
    module: '统计与导出',
    feature: '项目台账 / 督办台账 / 统计报表导出',
    admin: '全区范围导出',
    investment: '仅本单位导出',
    collaborator: '仅本单位督办导出',
  },
];

export const PermissionsPage: React.FC = () => {
  const { role, setRole } = useDemo();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Shield className="w-4 h-4 text-gov-600" />
          账号与角色分级授权矩阵
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          基于政务安全规范实行“角色菜单隔离 + 部门数据范围隔离”，点击下方角色卡片可立即切换体验
        </p>
      </div>

      {/* Role Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {(['leader', 'admin', 'investment', 'collaborator'] as UserRole[]).map((rKey) => {
          const p = ROLE_PROFILES[rKey];
          const isActive = role === rKey;
          return (
            <div
              key={rKey}
              onClick={() => setRole(rKey)}
              className={`rounded-xl border p-5 cursor-pointer transition-all ${
                isActive
                  ? 'border-gov-600 bg-gov-50/50 ring-2 ring-gov-500/20'
                  : 'border-slate-200 bg-white hover:border-gov-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-gov-100 text-gov-800">
                  {p.badge}
                </span>
                {isActive && (
                  <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> 当前体验中
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-slate-900 mt-3">{p.department}</h3>
              <div className="text-xs text-slate-500 mt-0.5">
                演示账号：{p.name}（{p.title}）
              </div>
              <p className="text-xs text-slate-600 mt-3 leading-relaxed">{p.description}</p>
            </div>
          );
        })}
      </div>

      {/* Matrix Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">所属板块</th>
                <th className="py-3 px-4">功能与数据权限项</th>
                <th className="py-3 px-4 text-center">招商管理部门（管理员）</th>
                <th className="py-3 px-4 text-center">招商部门（填报人）</th>
                <th className="py-3 px-4 text-center">协同单位（区直部门）</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {MATRIX.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4 font-medium text-slate-500">{row.module}</td>
                  <td className="py-3 px-4 font-semibold text-slate-800">{row.feature}</td>
                  <td className="py-3 px-4 text-center">
                    <span className="inline-block px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 font-medium">
                      {row.admin}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    {row.investment === '—' ? (
                      <Minus className="w-4 h-4 text-slate-300 mx-auto" />
                    ) : (
                      <span className="inline-block px-2.5 py-1 rounded bg-blue-50 text-gov-800 font-medium">
                        {row.investment}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {row.collaborator === '—' ? (
                      <Minus className="w-4 h-4 text-slate-300 mx-auto" />
                    ) : (
                      <span className="inline-block px-2.5 py-1 rounded bg-amber-50 text-amber-800 font-medium">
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
    </div>
  );
};
