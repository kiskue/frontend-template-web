const DEFAULT_PAGE_SIZE = 10;

/** Cuts one page out of a list, the way the query parameters ask for it. */
export function paginate<TItem>(items: readonly TItem[], params: URLSearchParams) {
  const page = Number(params.get('page') ?? 1);
  const pageSize = Number(params.get('pageSize') ?? DEFAULT_PAGE_SIZE);

  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    totalItems: items.length,
  };
}
