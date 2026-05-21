import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Briefcase, Mail, Phone, Users } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Tabs } from '../components/ui/Tabs';
import { Table } from '../components/ui/Table';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import {
  useCompany,
  useCompanyUsers,
  useCompanyVacancies,
} from '../hooks/useCompanies';
import { formatDate, formatInteger } from '../lib/utils';

export default function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const company = useCompany(id);
  const [tab, setTab] = useState<'users' | 'vacancies'>('users');
  const users = useCompanyUsers(tab === 'users' ? id : undefined, { limit: 50 });
  const vacancies = useCompanyVacancies(tab === 'vacancies' ? id : undefined, { limit: 50 });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(-1)}
          leftIcon={<ArrowLeft className="h-4 w-4" />}
        >
          Back
        </Button>
      </div>

      <Card>
        {company.isLoading ? (
          <div className="flex gap-4 items-center">
            <Skeleton className="h-14 w-14 rounded-2xl" />
            <div className="flex-1">
              <Skeleton className="h-5" width="40%" />
              <Skeleton className="h-3 mt-2" width="60%" />
            </div>
          </div>
        ) : !company.data ? (
          <p className="text-[#9ca3af]">Company not found.</p>
        ) : (
          <div className="flex flex-wrap gap-4 items-center">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#a855f7] grid place-items-center text-white font-display text-xl">
              {company.data.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-[200px]">
              <h2 className="font-display text-2xl text-white">{company.data.name}</h2>
              <div className="text-sm text-[#9ca3af] mt-1 flex flex-wrap gap-x-4 gap-y-1">
                {company.data.email && (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" /> {company.data.email}
                  </span>
                )}
                {company.data.phone_number && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" /> {company.data.phone_number}
                  </span>
                )}
                {company.data.INN && <span>INN {company.data.INN}</span>}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Metric icon={Users} label="Users" value={company.data.user_count} />
              <Metric icon={Briefcase} label="Vacancies" value={company.data.vacancy_count} />
            </div>
          </div>
        )}
      </Card>

      <Card padding="none">
        <Tabs
          tabs={[
            { key: 'users', label: 'Users', count: company.data?.user_count },
            { key: 'vacancies', label: 'Vacancies', count: company.data?.vacancy_count },
          ]}
          active={tab}
          onChange={(k) => setTab(k as typeof tab)}
          className="px-4"
        />
        <div className="p-4">
          {tab === 'users' ? (
            <Table
              data={users.data?.items ?? []}
              rowKey={(u) => u.id}
              loading={users.isLoading}
              columns={[
                {
                  key: 'name',
                  header: 'Name',
                  cell: (u) => (
                    <span className="text-white">{u.full_name || `${u.name} ${u.surname}`}</span>
                  ),
                },
                {
                  key: 'username',
                  header: 'Username',
                  cell: (u) => <span className="text-[#9ca3af]">@{u.username}</span>,
                },
                {
                  key: 'role',
                  header: 'Role',
                  cell: (u) => <StatusBadge status={u.role} />,
                },
                {
                  key: 'group',
                  header: 'Group',
                  cell: (u) =>
                    u.group_name ? (
                      <Badge tone="muted">{u.group_name}</Badge>
                    ) : (
                      <span className="text-[#6b7280]">—</span>
                    ),
                },
              ]}
            />
          ) : (
            <Table
              data={vacancies.data?.items ?? []}
              rowKey={(v) => v.id}
              loading={vacancies.isLoading}
              columns={[
                {
                  key: 'job_name',
                  header: 'Job',
                  cell: (v) => <span className="text-white">{v.job_name}</span>,
                },
                {
                  key: 'tag',
                  header: 'Tag',
                  cell: (v) => <Badge tone="accent">{v.tag}</Badge>,
                },
                {
                  key: 'status',
                  header: 'Status',
                  cell: (v) =>
                    v.status ? <StatusBadge status={v.status} /> : (
                      <span className="text-[#6b7280]">—</span>
                    ),
                },
                {
                  key: 'dates',
                  header: 'Dates',
                  cell: (v) => (
                    <span className="text-[#9ca3af] text-xs">
                      {formatDate(v.start_date)} → {formatDate(v.end_date)}
                    </span>
                  ),
                },
                {
                  key: 'candidates',
                  header: 'Candidates',
                  cell: (v) => (
                    <span className="text-white">{formatInteger(v.candidate_count)}</span>
                  ),
                },
              ]}
            />
          )}
        </div>
      </Card>
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Users;
  label: string;
  value?: number;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-9 w-9 rounded-lg bg-[var(--color-accent-soft)] grid place-items-center">
        <Icon className="h-4 w-4 text-[#a5b4fc]" />
      </div>
      <div>
        <div className="font-display text-base text-white">{formatInteger(value)}</div>
        <div className="text-[10px] uppercase tracking-wider text-[#6b7280]">{label}</div>
      </div>
    </div>
  );
}
