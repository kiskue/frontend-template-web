import { Link } from '@tanstack/react-router';
import { ChevronLeftIcon } from 'lucide-react';
import { Fragment } from 'react';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { cn } from '@/lib/utils/cn';

export interface BreadcrumbEntry {
  label: string;
  /** The path of the page, for example "/dashboard/users". */
  path: string;
}

interface BreadcrumbsProps {
  /** From the top level down. The last entry is the current page. */
  entries: readonly BreadcrumbEntry[];
}

export function Breadcrumbs({ entries }: BreadcrumbsProps) {
  if (entries.length === 0) return null;

  const currentIndex = entries.length - 1;
  // A phone has room for one entry. On a main page, that is its name. Below one, it is the way back,
  // because the navigation does not lead there and the title says the name already.
  const phoneIndex = entries.length > 2 ? currentIndex - 1 : currentIndex;

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        {entries.map(({ label, path }, index) => {
          const isCurrentPage = index === currentIndex;

          return (
            <Fragment key={path}>
              <BreadcrumbItem
                className={cn(
                  'min-w-0',
                  !isCurrentPage && 'sm:min-w-auto',
                  index !== phoneIndex && 'hidden sm:inline-flex',
                )}
              >
                {isCurrentPage ? (
                  <BreadcrumbPage className="truncate">{label}</BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link to={path} className="flex min-w-0 items-center gap-1 pointer-coarse:py-3">
                      <ChevronLeftIcon aria-hidden="true" className="size-4 shrink-0 sm:hidden" />
                      <span className="truncate">{label}</span>
                    </Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!isCurrentPage && <BreadcrumbSeparator className="hidden sm:list-item" />}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
