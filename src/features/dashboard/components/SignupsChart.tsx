import { useState } from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useDateFormatter } from '@/hooks/useDateFormatter';
import { cn } from '@/lib/utils/cn';
import { getLocale } from '@/lib/utils/getLocale';
import { pluralize } from '@/lib/utils/pluralize';

import type { DashboardSummary } from '../types/dashboard.types';
import { getAxisTicks } from '../utils/getAxisTicks';

type SignupWeek = DashboardSummary['signupsByWeek'][number];

/** On a narrow phone, more columns than this would be too thin to tap. The table has all weeks. */
const NARROW_WEEK_COUNT = 8;

const weekLabelFormatter = new Intl.DateTimeFormat(getLocale(), { month: 'short', day: 'numeric' });

function getWeekLabel({ weekStart }: SignupWeek): string {
  return weekLabelFormatter.format(new Date(`${weekStart}T00:00:00`));
}

/**
 * A column chart made of plain elements: one series does not justify a chart library. Each column can
 * be reached with the Tab key, so the values are available without a mouse.
 */
export function SignupsChart({ weeks }: { weeks: readonly SignupWeek[] }) {
  const ticks = getAxisTicks(Math.max(...weeks.map((week) => week.count), 0));
  const topTick = ticks.at(-1) ?? 1;
  const firstNarrowIndex = weeks.length - NARROW_WEEK_COUNT;

  return (
    <div className="@container flex gap-3 pt-2">
      <div aria-hidden="true" className="relative h-48 w-5 text-right text-caption">
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute right-0 translate-y-1/2 leading-none text-muted-foreground tabular-nums"
            style={{ bottom: `${(tick / topTick) * 100}%` }}
          >
            {tick}
          </span>
        ))}
      </div>

      <div className="min-w-0 flex-1">
        <div className="relative h-48">
          {ticks.map((tick) => (
            <div
              key={tick}
              aria-hidden="true"
              className={cn('absolute inset-x-0 border-t', tick === 0 && 'border-input')}
              style={{ bottom: `${(tick / topTick) * 100}%` }}
            />
          ))}
          <ol className="absolute inset-0 flex">
            {weeks.map((week, index) => (
              <li
                key={week.weekStart}
                className={cn('flex-1', index < firstNarrowIndex && 'hidden @xs:block')}
              >
                <SignupColumn week={week} height={week.count / topTick} />
              </li>
            ))}
          </ol>
        </div>

        <div aria-hidden="true" className="mt-2 flex h-4 text-caption text-muted-foreground">
          {weeks.map((week, index) => {
            const weeksAgo = weeks.length - 1 - index;

            return (
              <span
                key={week.weekStart}
                className={cn(
                  'flex flex-1 justify-center whitespace-nowrap',
                  index < firstNarrowIndex && 'hidden @xs:flex',
                )}
              >
                {/* Every fourth label fits on a phone, every second one on larger screens. */}
                {weeksAgo % 2 === 0 && (
                  <span className={cn(weeksAgo % 4 !== 0 && 'hidden @md:inline')}>
                    {getWeekLabel(week)}
                  </span>
                )}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface SignupColumnProps {
  week: SignupWeek;
  /** Share of the plot height, from 0 to 1. */
  height: number;
}

function SignupColumn({ week, height }: SignupColumnProps) {
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);
  const value = pluralize(week.count, 'new user');
  const weekName = `Week of ${getWeekLabel(week)}`;

  return (
    <Tooltip open={isTooltipOpen} onOpenChange={setIsTooltipOpen} delayDuration={0}>
      <TooltipTrigger
        type="button"
        aria-label={`${weekName}: ${value}`}
        // Touch screens have no hover. Radix closes tooltips on a click, so a tap has to open it.
        onClick={(event) => {
          event.preventDefault();
          setIsTooltipOpen(true);
        }}
        className="group flex size-full items-end justify-center rounded-sm px-px outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-0.5"
      >
        <span
          className="w-full max-w-6 rounded-t-[4px] bg-chart-1 group-hover:opacity-80 group-focus-visible:opacity-80 forced-colors:bg-[CanvasText]"
          style={{ height: `${height * 100}%` }}
        />
      </TooltipTrigger>
      <TooltipContent side="top" sideOffset={4} className="flex-col items-start gap-0">
        <span className="font-semibold">{value}</span>
        <span>{weekName}</span>
      </TooltipContent>
    </Tooltip>
  );
}

/** The same numbers as text, for everyone who prefers to read or copy them. */
export function SignupsTable({ weeks }: { weeks: readonly SignupWeek[] }) {
  const formatDate = useDateFormatter();

  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b text-left text-muted-foreground">
          <th scope="col" className="py-2 font-medium">
            Week starting
          </th>
          <th scope="col" className="py-2 text-right font-medium">
            New users
          </th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {weeks.map((week) => (
          <tr key={week.weekStart}>
            <td className="py-1.5">{formatDate(week.weekStart)}</td>
            <td className="py-1.5 text-right tabular-nums">{week.count}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
