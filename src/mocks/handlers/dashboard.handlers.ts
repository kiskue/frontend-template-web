import { http, HttpResponse } from 'msw/http';

import type { AuditEntry } from '@/features/audit-log';
import type { Activity, DashboardSummary } from '@/features/dashboard';
import type { User } from '@/features/users';
import { USER_ROLES } from '@/lib/permissions';
import { toCalendarDate } from '@/lib/utils/formatDate';

import type { HandlerOptions } from '../handler.types';
import { requireUser } from '../session';

const WEEK_COUNT = 12;
const ACTIVITIES_PER_PAGE = 6;

/** The dashboard shows what happened to users. Sign-ins and refusals are in the audit log only. */
const ACTIVITY_ACTIONS: readonly Activity['action'][] = [
  'user_added',
  'user_updated',
  'user_suspended',
  'user_deleted',
  'role_changed',
];

function getMonday(date: Date): Date {
  const daysSinceMonday = (date.getDay() + 6) % 7;

  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysSinceMonday);
}

function countSignupsByWeek(users: readonly User[]): DashboardSummary['signupsByWeek'] {
  const currentMonday = getMonday(new Date());
  const weekStarts = Array.from({ length: WEEK_COUNT }, (_, index) => {
    const monday = new Date(currentMonday);
    monday.setDate(monday.getDate() - 7 * (WEEK_COUNT - 1 - index));

    return toCalendarDate(monday);
  });
  const userWeeks = users.map((user) => toCalendarDate(getMonday(new Date(user.createdAt))));

  return weekStarts.map((weekStart) => ({
    weekStart,
    count: userWeeks.filter((userWeek) => userWeek === weekStart).length,
  }));
}

function summarize(users: readonly User[]): DashboardSummary {
  const countStatus = (status: User['status']) =>
    users.filter((user) => user.status === status).length;

  return {
    userCounts: {
      total: users.length,
      active: countStatus('active'),
      invited: countStatus('invited'),
      suspended: countStatus('suspended'),
    },
    signupsByWeek: countSignupsByWeek(users),
    usersByRole: USER_ROLES.map((role) => ({
      role,
      count: users.filter((user) => user.role === role).length,
    })),
  };
}

function toActivities({ id, occurredAt, actor, action, target, outcome }: AuditEntry): Activity[] {
  const activityAction = ACTIVITY_ACTIONS.find((item) => item === action);
  if (!activityAction || !actor || !target || outcome !== 'success') return [];

  return [{ id, occurredAt, action: activityAction, actorName: actor.name, userName: target.name }];
}

export function createDashboardHandlers({ baseUrl, database }: HandlerOptions) {
  return [
    http.get(`${baseUrl}/dashboard/summary`, () => {
      requireUser(database);

      return HttpResponse.json(summarize(database.read().users));
    }),

    http.get(`${baseUrl}/dashboard/activity`, ({ request }) => {
      // The history names people, so it is for those who manage them.
      requireUser(database, 'users:manage');
      const activities = database.read().auditLog.flatMap(toActivities);
      const cursor = new URL(request.url).searchParams.get('cursor');
      // The cursor is the last item that was sent. New activities at the top cannot shift the pages.
      const start = cursor ? activities.findIndex(({ id }) => id === cursor) + 1 : 0;
      const items = activities.slice(start, start + ACTIVITIES_PER_PAGE);
      const hasMore = start + ACTIVITIES_PER_PAGE < activities.length;

      return HttpResponse.json({ items, nextCursor: hasMore ? (items.at(-1)?.id ?? null) : null });
    }),
  ];
}
