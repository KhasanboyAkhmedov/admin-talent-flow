import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Search, Users2, X } from 'lucide-react';
import { useInfiniteUserSearch } from '../../hooks/useUsers';
import { useGroups } from '../../hooks/useGroups';
import { useDebounce } from '../../utils/useDebounce';
import { initials } from '../../lib/utils';
import { Badge } from './Badge';
import { Skeleton } from './Skeleton';

export interface PickedUser {
  id: string;
  full_name: string;
  username: string;
  email?: string;
  group_name?: string;
}

export interface PickedGroup {
  group_name: string;
  user_count?: number;
}

interface UserPickerProps {
  /** Currently selected users. */
  selectedUsers: PickedUser[];
  /** Currently selected groups. */
  selectedGroups: PickedGroup[];
  onChangeUsers: (next: PickedUser[]) => void;
  onChangeGroups: (next: PickedGroup[]) => void;
  /** Whether to show the groups tab. Default: true. */
  showGroups?: boolean;
  /** Optional ids to hide from results (e.g. users already assigned). */
  excludeUserIds?: string[];
  className?: string;
  /** Max height for the result list. Default: 280px. */
  listHeight?: string;
}

type Tab = 'users' | 'groups';

/**
 * Multi-select picker for users + groups.
 *
 * - Debounced (250 ms) search through `GET /admin/users/search`.
 * - Group selection works in parallel: a chosen group still works alongside any
 *   individually picked users.
 * - Users selected inside or outside a group remain selectable / deselectable.
 */
export function UserPicker({
  selectedUsers,
  selectedGroups,
  onChangeUsers,
  onChangeGroups,
  showGroups = true,
  excludeUserIds,
  className,
  listHeight = '280px',
}: UserPickerProps) {
  const [tab, setTab] = useState<Tab>('users');
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 250);
  const search$ = useInfiniteUserSearch(
    { q: debounced || undefined, pageSize: 10 },
    tab === 'users',
  );
  const groups$ = useGroups();

  const searchUsers = useMemo(
    () => (search$.data?.pages ?? []).flatMap((page) => page.items),
    [search$.data],
  );
  const totalMatches = search$.data?.pages?.[0]?.total ?? 0;

  const listRef = useRef<HTMLDivElement | null>(null);
  const handleScroll = () => {
    const el = listRef.current;
    if (!el || tab !== 'users') return;
    if (!search$.hasNextPage || search$.isFetchingNextPage) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 64) {
      search$.fetchNextPage();
    }
  };

  const selectedUserIds = useMemo(() => new Set(selectedUsers.map((u) => u.id)), [selectedUsers]);
  const selectedGroupNames = useMemo(
    () => new Set(selectedGroups.map((g) => g.group_name)),
    [selectedGroups],
  );
  const excluded = useMemo(() => new Set(excludeUserIds ?? []), [excludeUserIds]);

  // Reset to users tab if groups gets hidden.
  useEffect(() => {
    if (!showGroups && tab === 'groups') setTab('users');
  }, [showGroups, tab]);

  const toggleUser = (u: PickedUser) => {
    if (selectedUserIds.has(u.id)) {
      onChangeUsers(selectedUsers.filter((x) => x.id !== u.id));
    } else {
      onChangeUsers([...selectedUsers, u]);
    }
  };

  const toggleGroup = (g: PickedGroup) => {
    if (selectedGroupNames.has(g.group_name)) {
      onChangeGroups(selectedGroups.filter((x) => x.group_name !== g.group_name));
    } else {
      onChangeGroups([...selectedGroups, g]);
    }
  };

  return (
    <div className={'flex flex-col gap-3 ' + (className ?? '')}>
      {/* Pills row */}
      {(selectedUsers.length > 0 || selectedGroups.length > 0) && (
        <div className="flex flex-wrap gap-1.5">
          {selectedGroups.map((g) => (
            <Pill
              key={'g-' + g.group_name}
              label={`@${g.group_name}`}
              tone="accent"
              onRemove={() => toggleGroup(g)}
            />
          ))}
          {selectedUsers.map((u) => (
            <Pill
              key={'u-' + u.id}
              label={u.full_name || u.username}
              tone="muted"
              onRemove={() => toggleUser(u)}
            />
          ))}
        </div>
      )}

      {/* Tabs (only when groups are shown) */}
      {showGroups && (
        <div className="flex items-center gap-1 border-b border-[var(--color-border)]">
          {(
            [
              { key: 'users' as const, label: 'Users' },
              { key: 'groups' as const, label: 'Groups' },
            ]
          ).map((t) => {
            const isActive = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={
                  'relative px-3 py-2 text-xs font-medium transition-colors ' +
                  (isActive
                    ? 'text-[var(--color-fg)]'
                    : 'text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]')
                }
              >
                {t.label}
                {isActive && (
                  <span className="absolute left-2 right-2 bottom-0 h-[2px] bg-[#6366f1] rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Search bar */}
      {tab === 'users' && (
        <div className="relative">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-fg-subtle)] pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users by name, email, or username…"
            className="w-full h-10 bg-[var(--color-surface-1)] border border-[var(--color-border-strong)] rounded-lg pl-9 pr-9 text-sm text-[var(--color-fg)] placeholder-[var(--color-fg-subtle)] focus:outline-none focus:border-[#6366f1] focus:ring-2 focus:ring-[#6366f1]/30"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 grid place-items-center text-[var(--color-fg-subtle)] hover:text-[var(--color-fg)]"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Result list */}
      <div
        ref={listRef}
        onScroll={handleScroll}
        className="border border-[var(--color-border)] rounded-lg divide-y divide-[var(--color-border)] overflow-y-auto bg-[var(--color-surface-1)]"
        style={{ maxHeight: listHeight }}
      >
        {tab === 'users' ? (
          search$.isLoading && searchUsers.length === 0 ? (
            <div className="p-3 flex flex-col gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10" />
              ))}
            </div>
          ) : searchUsers.length === 0 ? (
            <div className="p-6 text-center text-sm text-[var(--color-fg-muted)]">
              No users match “{debounced || search}”.
            </div>
          ) : (
            <>
              {searchUsers
                .filter((u) => !excluded.has(u.id))
                .map((u) => {
                  const isPicked = selectedUserIds.has(u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() =>
                        toggleUser({
                          id: u.id,
                          full_name:
                            u.full_name ||
                            `${u.name ?? ''} ${u.surname ?? ''}`.trim() ||
                            u.username,
                          username: u.username,
                          email: u.email,
                          group_name: u.group_name,
                        })
                      }
                      className={
                        'w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ' +
                        (isPicked
                          ? 'bg-[var(--color-accent-soft)]'
                          : 'hover:bg-[var(--color-surface-2)]')
                      }
                    >
                      <div className="h-8 w-8 shrink-0 rounded-full bg-gradient-to-br from-[#6366f1] to-[#a855f7] grid place-items-center text-[11px] font-semibold text-white">
                        {initials(u.full_name || u.username)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm text-[var(--color-fg)] truncate">
                          {u.full_name || u.username}
                        </div>
                        <div className="text-xs text-[var(--color-fg-subtle)] truncate">
                          @{u.username}
                          {u.email ? ` · ${u.email}` : ''}
                        </div>
                      </div>
                      {u.group_name && (
                        <Badge tone="muted" className="hidden sm:inline-flex">
                          {u.group_name}
                        </Badge>
                      )}
                      <input
                        type="checkbox"
                        readOnly
                        checked={isPicked}
                        className="h-4 w-4 accent-[#6366f1] ml-2"
                      />
                    </button>
                  );
                })}
              {search$.isFetchingNextPage && (
                <div className="flex items-center justify-center gap-2 py-3 text-xs text-[var(--color-fg-muted)]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Loading more…
                </div>
              )}
              {!search$.hasNextPage && searchUsers.length > 0 && (
                <div className="py-2 text-center text-[11px] text-[var(--color-fg-subtle)]">
                  Showing all {totalMatches} result{totalMatches === 1 ? '' : 's'}.
                </div>
              )}
            </>
          )
        ) : groups$.isLoading && !groups$.data ? (
          <div className="p-3 flex flex-col gap-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : (groups$.data?.items ?? []).length === 0 ? (
          <div className="p-6 text-center text-sm text-[var(--color-fg-muted)]">
            No groups yet. Assign a group name to users to create one.
          </div>
        ) : (
          groups$.data!.items.map((g) => {
            const isPicked = selectedGroupNames.has(g.group_name);
            return (
              <button
                key={g.group_name}
                type="button"
                onClick={() => toggleGroup({ group_name: g.group_name, user_count: g.user_count })}
                className={
                  'w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ' +
                  (isPicked
                    ? 'bg-[var(--color-accent-soft)]'
                    : 'hover:bg-[var(--color-surface-2)]')
                }
              >
                <div className="h-8 w-8 shrink-0 rounded-lg bg-[var(--color-surface-3)] grid place-items-center text-[var(--color-accent-fg)]">
                  <Users2 className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-[var(--color-fg)] truncate">{g.group_name}</div>
                  <div className="text-xs text-[var(--color-fg-subtle)]">
                    {g.user_count ?? 0} member{(g.user_count ?? 0) === 1 ? '' : 's'}
                  </div>
                </div>
                <input
                  type="checkbox"
                  readOnly
                  checked={isPicked}
                  className="h-4 w-4 accent-[#6366f1]"
                />
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

function Pill({
  label,
  tone,
  onRemove,
}: {
  label: string;
  tone: 'accent' | 'muted';
  onRemove: () => void;
}) {
  const toneClass =
    tone === 'accent'
      ? 'bg-[var(--color-accent-soft)] text-[var(--color-accent-fg)] border-[color:var(--color-accent)]/30'
      : 'bg-[var(--color-surface-2)] text-[var(--color-fg)] border-[var(--color-border-strong)]';
  return (
    <span
      className={
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs ' + toneClass
      }
    >
      {label}
      <button
        type="button"
        onClick={onRemove}
        className="h-4 w-4 grid place-items-center rounded-full hover:bg-[var(--color-surface-3)]"
        aria-label={`Remove ${label}`}
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}
