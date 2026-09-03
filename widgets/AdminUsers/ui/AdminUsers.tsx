"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  useInfiniteQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { ChevronsUpDown, Search, X } from "lucide-react";
import {
  listUsers,
  updateUserRoles,
  useAuthReady,
  useMe,
  usePermissionsStore,
  USERS_LIST_PAGE_SIZE,
  type PaginatedUsers,
  type UpdateUserRolesInput,
  type UserProfile,
} from "@/entities/user";
import { EVENT_PAGE_SURFACE_CLASS } from "@/entities/event";
import { ApiError } from "@/shared/api/http";
import { queryKeys } from "@/shared/lib/query";
import { cn } from "@/shared/lib/utils";
import { BackToTopButton } from "@/shared/ui/back-to-top-button";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";
import { Loader } from "@/shared/ui/loader";
import { Modal, ModalActions } from "@/shared/ui/modal";
import { notify } from "@/shared/ui/notify";

type RoleKey = "isRegistrar" | "isJudge" | "isAdmin";

type RoleDraft = {
  isRegistrar: boolean;
  isJudge: boolean;
  isAdmin: boolean;
};

const ROLES: {
  key: RoleKey;
  label: string;
  hint: string;
}[] = [
  {
    key: "isRegistrar",
    label: "Регистратор",
    hint: "Создаёт и ведёт события",
  },
  {
    key: "isJudge",
    label: "Судья",
    hint: "Судейская панель и бои",
  },
  {
    key: "isAdmin",
    label: "Админ",
    hint: "Назначает только супер-админ",
  },
];

function roleLocked(
  user: UserProfile,
  key: RoleKey,
  canEditAdmin: boolean,
  isSelf: boolean,
): boolean {
  if (isSelf) return true;
  if (user.isSuperAdmin) return true;
  if (key === "isAdmin" && !canEditAdmin) return true;
  return false;
}

function rolesSnapshot(user: UserProfile): RoleDraft {
  return {
    isRegistrar: Boolean(user.isRegistrar),
    isJudge: Boolean(user.isJudge),
    isAdmin: Boolean(user.isAdmin),
  };
}

function rolesLabel(user: UserProfile): string {
  if (user.isSuperAdmin) return "Супер-админ";
  const parts = ROLES.filter((role) => Boolean(user[role.key])).map(
    (role) => role.label,
  );
  return parts.length > 0 ? parts.join(", ") : "Назначить роли";
}

function buildRolesPatch(
  from: RoleDraft,
  to: RoleDraft,
  canEditAdmin: boolean,
): UpdateUserRolesInput {
  const patch: UpdateUserRolesInput = {};
  if (from.isRegistrar !== to.isRegistrar) {
    patch.isRegistrar = to.isRegistrar;
  }
  if (from.isJudge !== to.isJudge) {
    patch.isJudge = to.isJudge;
  }
  if (canEditAdmin && from.isAdmin !== to.isAdmin) {
    patch.isAdmin = to.isAdmin;
  }
  return patch;
}

function RolesChecklist({
  user,
  draft,
  canEditAdmin,
  isSelf,
  disabled,
  onChange,
}: {
  user: UserProfile;
  draft: RoleDraft;
  canEditAdmin: boolean;
  isSelf: boolean;
  disabled?: boolean;
  onChange: (key: RoleKey, value: boolean) => void;
}) {
  return (
    <ul className="flex flex-col gap-0.5">
      {ROLES.map((role) => {
        const locked = roleLocked(user, role.key, canEditAdmin, isSelf);
        const id = `${user.id}-${role.key}`;

        return (
          <li key={role.key}>
            <label
              htmlFor={id}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-md px-1 py-2.5 transition-colors sm:px-2",
                locked || disabled
                  ? "cursor-not-allowed opacity-55"
                  : "hover:bg-foreground/5",
              )}
            >
              <Checkbox
                id={id}
                checked={draft[role.key]}
                disabled={locked || disabled}
                className="mt-0.5"
                onCheckedChange={(value) => {
                  if (locked || disabled) return;
                  onChange(role.key, value === true);
                }}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-foreground">
                  {role.label}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {role.hint}
                </span>
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

function RolesEditor({
  user,
  canEditAdmin,
  isSelf,
  pending,
  onSave,
}: {
  user: UserProfile;
  canEditAdmin: boolean;
  isSelf: boolean;
  pending: boolean;
  onSave: (patch: UpdateUserRolesInput) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<RoleDraft>(() => rolesSnapshot(user));
  const editable = !isSelf && !user.isSuperAdmin;
  const initial = rolesSnapshot(user);
  const dirty =
    draft.isRegistrar !== initial.isRegistrar ||
    draft.isJudge !== initial.isJudge ||
    draft.isAdmin !== initial.isAdmin;
  const label = rolesLabel(user);
  const empty = !user.isSuperAdmin && !ROLES.some((role) => user[role.key]);

  const handleOpenChange = (next: boolean) => {
    if (pending) return;
    if (next) setDraft(rolesSnapshot(user));
    setOpen(next);
  };

  if (!editable) {
    return (
      <p
        className={cn(
          "text-sm leading-snug",
          user.isSuperAdmin
            ? "font-medium text-amber-700 dark:text-amber-300"
            : "font-medium text-foreground",
        )}
      >
        {label}
      </p>
    );
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        className={cn(
          "h-10 w-full justify-between border-foreground/20 bg-transparent px-3 shadow-none sm:h-9",
          empty
            ? "font-normal text-muted-foreground"
            : "font-medium text-foreground",
        )}
        aria-label={`Роли: ${user.email}`}
        onClick={() => handleOpenChange(true)}
      >
        <span className="truncate">{label}</span>
        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
      </Button>

      <Modal
        open={open}
        onOpenChange={handleOpenChange}
        title="Роли"
        description={user.name?.trim() || user.email}
        contentClassName="sm:max-w-md"
        footer={
          <ModalActions
            confirmLabel="Сохранить"
            confirmPendingLabel="Сохраняем…"
            pending={pending}
            disabled={!dirty}
            onCancel={() => handleOpenChange(false)}
            onConfirm={() => {
              void (async () => {
                const patch = buildRolesPatch(initial, draft, canEditAdmin);
                if (Object.keys(patch).length === 0) {
                  setOpen(false);
                  return;
                }
                const ok = await onSave(patch);
                if (ok) setOpen(false);
              })();
            }}
          />
        }
      >
        <div className="py-2">
          <RolesChecklist
            user={user}
            draft={draft}
            canEditAdmin={canEditAdmin}
            isSelf={isSelf}
            disabled={pending}
            onChange={(key, value) => {
              setDraft((current) => ({ ...current, [key]: value }));
            }}
          />
        </div>
      </Modal>
    </>
  );
}

const USER_GRID_CLASS =
  "lg:grid lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1.3fr)_minmax(0,1fr)_minmax(11rem,13rem)] lg:items-start lg:gap-x-4";

function UserEmail({
  email,
  verified,
  className,
}: {
  email: string;
  verified: boolean;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="break-all text-sm leading-snug text-muted-foreground">
        {email}
      </p>
      {!verified ? (
        <p className="mt-0.5 text-xs leading-snug text-amber-700 dark:text-amber-300">
          не подтверждён
        </p>
      ) : null}
    </div>
  );
}

function UserRow({
  user,
  isSelf,
  canEditAdmin,
  pending,
  onSave,
}: {
  user: UserProfile;
  isSelf: boolean;
  canEditAdmin: boolean;
  pending: boolean;
  onSave: (patch: UpdateUserRolesInput) => Promise<boolean>;
}) {
  const organization = user.organization?.trim();

  return (
    <li
      className={cn(
        "flex flex-col gap-3 px-4 py-3.5",
        "sm:flex-row sm:items-start sm:justify-between sm:gap-4",
        USER_GRID_CLASS,
        isSelf && "bg-foreground/[0.04]",
      )}
    >
      <div className="min-w-0 flex-1 lg:flex-none">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-[15px] leading-snug font-medium text-foreground">
            {user.name?.trim() || "Без имени"}
          </p>
          {isSelf ? (
            <span className="rounded-md bg-foreground/8 px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              ваш аккаунт
            </span>
          ) : null}
        </div>
        <UserEmail
          email={user.email}
          verified={user.emailVerified}
          className="mt-1 lg:hidden"
        />
        {organization ? (
          <p className="mt-0.5 text-sm leading-snug text-muted-foreground lg:hidden">
            {organization}
          </p>
        ) : null}
      </div>

      <UserEmail
        email={user.email}
        verified={user.emailVerified}
        className="hidden lg:block"
      />

      <p className="hidden min-w-0 text-sm leading-snug text-muted-foreground lg:block">
        {organization || "—"}
      </p>

      <div className="min-w-0 w-full sm:w-[13rem] sm:shrink-0 lg:w-auto">
        <RolesEditor
          user={user}
          canEditAdmin={canEditAdmin}
          isSelf={isSelf}
          pending={pending}
          onSave={onSave}
        />
      </div>
    </li>
  );
}

export function AdminUsers() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const ready = useAuthReady();
  const { me, loading: meLoading } = useMe();
  const { isAuth } = usePermissionsStore();
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const canAccess = Boolean(me?.isAdmin || me?.isSuperAdmin);
  const canEditAdmin = Boolean(me?.isSuperAdmin);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!ready || meLoading) return;
    if (!isAuth || !canAccess) {
      router.replace("/");
    }
  }, [ready, meLoading, isAuth, canAccess, router]);

  const usersQuery = useInfiniteQuery({
    queryKey: queryKeys.users.list(debouncedSearch),
    queryFn: ({ pageParam }) =>
      listUsers({
        q: debouncedSearch || undefined,
        page: pageParam,
        limit: USERS_LIST_PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.page + 1 : undefined,
    enabled: ready && isAuth && canAccess,
  });

  const users = useMemo(
    () => usersQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [usersQuery.data],
  );

  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          usersQuery.hasNextPage &&
          !usersQuery.isFetchingNextPage &&
          !usersQuery.isFetchNextPageError
        ) {
          void usersQuery.fetchNextPage();
        }
      },
      { rootMargin: "240px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [
    usersQuery.fetchNextPage,
    usersQuery.hasNextPage,
    usersQuery.isFetchingNextPage,
    usersQuery.isFetchNextPageError,
    users.length,
  ]);

  const handleSaveRoles = async (
    user: UserProfile,
    patch: UpdateUserRolesInput,
  ): Promise<boolean> => {
    setPendingUserId(user.id);
    try {
      const updated = await updateUserRoles(user.id, patch);
      queryClient.setQueriesData<InfiniteData<PaginatedUsers>>(
        { queryKey: queryKeys.users.all },
        (current) => {
          if (!current?.pages) return current;
          return {
            ...current,
            pages: current.pages.map((page) => ({
              ...page,
              items: page.items.map((row) =>
                row.id === updated.id ? updated : row,
              ),
            })),
          };
        },
      );
      return true;
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "Не удалось обновить роли";
      notify.error(message);
      return false;
    } finally {
      setPendingUserId(null);
    }
  };

  if (!ready || meLoading || !canAccess) {
    return (
      <div className="flex justify-center py-16">
        <Loader size="lg" label="Загрузка..." />
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold tracking-tight text-foreground sm:mb-5 sm:text-2xl">
        Управление пользователями
      </h1>

      <div className="relative mb-4">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Имя, email или клуб"
          autoComplete="off"
          className="h-11 w-full border-foreground/15 bg-[var(--event-page-surface)] pr-10 pl-9 [&::-webkit-search-cancel-button]:hidden"
          aria-label="Поиск пользователей"
        />
        {searchInput ? (
          <button
            type="button"
            onClick={() => {
              setSearchInput("");
              setDebouncedSearch("");
            }}
            className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground"
            aria-label="Очистить"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {usersQuery.isLoading && !usersQuery.data ? (
        <div className="flex justify-center py-16">
          <Loader size="lg" label="Загрузка..." />
        </div>
      ) : usersQuery.isError && users.length === 0 ? (
        <div
          className={cn(
            "rounded-xl p-4 text-sm text-red-600 dark:text-red-400",
            EVENT_PAGE_SURFACE_CLASS,
          )}
        >
          {usersQuery.error instanceof ApiError
            ? usersQuery.error.message
            : "Не удалось загрузить пользователей"}
        </div>
      ) : users.length === 0 ? (
        <div
          className={cn(
            "rounded-xl p-4 text-sm text-muted-foreground",
            EVENT_PAGE_SURFACE_CLASS,
          )}
        >
          {debouncedSearch ? "Никого не нашли" : "Пользователей пока нет"}
        </div>
      ) : (
        <div
          className={cn(
            "overflow-hidden rounded-xl",
            EVENT_PAGE_SURFACE_CLASS,
          )}
        >
          <div
            className={cn(
              "hidden border-b border-foreground/8 px-4 py-2.5 text-xs font-medium tracking-wide text-muted-foreground uppercase lg:grid",
              USER_GRID_CLASS,
            )}
          >
            <span>ФИО</span>
            <span>Email</span>
            <span>Клуб</span>
            <span>Роли</span>
          </div>
          <ul className="divide-y divide-foreground/8">
            {users.map((user) => (
              <UserRow
                key={user.id}
                user={user}
                isSelf={user.id === me?.id}
                canEditAdmin={canEditAdmin}
                pending={pendingUserId === user.id}
                onSave={(patch) => handleSaveRoles(user, patch)}
              />
            ))}
          </ul>
          <div ref={loadMoreRef} className="px-4 py-3">
            {usersQuery.isFetchingNextPage ? (
              <div className="flex justify-center">
                <Loader size="sm" label="Ещё пользователи..." />
              </div>
            ) : usersQuery.isFetchNextPageError ? (
              <div className="flex flex-col items-center gap-2">
                <p className="text-sm text-red-600 dark:text-red-400">
                  Не удалось загрузить ещё
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="h-8"
                  onClick={() => void usersQuery.fetchNextPage()}
                >
                  Повторить
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      )}
      <BackToTopButton />
    </div>
  );
}
