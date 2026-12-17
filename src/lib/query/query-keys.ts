/**
 * Creates the query keys of one resource. The keys form a tree, so an update can invalidate one
 * record (`detail`), every list (`lists`) or everything about the resource (`all`).
 */
export function createQueryKeys<const TScope extends string>(scope: TScope) {
  return {
    all: [scope] as const,
    lists: [scope, 'list'] as const,
    list: <TFilters extends object>(filters: TFilters) => [scope, 'list', filters] as const,
    details: [scope, 'detail'] as const,
    detail: (id: string) => [scope, 'detail', id] as const,
  };
}
