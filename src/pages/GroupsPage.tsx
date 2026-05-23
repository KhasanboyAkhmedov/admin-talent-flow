import { Users2 } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { useGroups } from '../hooks/useGroups';
import { formatInteger } from '../lib/utils';

export default function GroupsPage() {
  const groups = useGroups();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Cohorts"
        title="Groups"
        description="Group-scoped user counts for assignments and reporting."
      />

      {groups.isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-4" width="60%" />
              <Skeleton className="h-8 mt-3" width="40%" />
            </Card>
          ))}
        </div>
      ) : (groups.data?.items?.length ?? 0) === 0 ? (
        <Card>
          <EmptyState
            icon={Users2}
            title="No groups yet"
            description="Groups appear automatically once users are tagged with a group name."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {(groups.data?.items ?? []).map((g) => (
            <Card key={g.group_name} hover>
              <div className="flex items-start justify-between">
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-wider text-[#6b7280]">Group</p>
                  <p className="font-display text-lg text-white mt-1 truncate">
                    {g.group_name}
                  </p>
                </div>
                <div className="h-9 w-9 rounded-xl bg-[var(--color-accent-soft)] grid place-items-center">
                  <Users2 className="h-4 w-4 text-[#a5b4fc]" />
                </div>
              </div>
              <p className="font-display text-2xl text-white mt-3">
                {formatInteger(g.user_count)}
              </p>
              <p className="text-xs text-[#6b7280]">users</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
