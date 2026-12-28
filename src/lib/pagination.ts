export const defaultPageSize = 20;
const maxOffset = 2_147_483_647;
type QueryValue = string | string[] | undefined;

export function getSearchTerm(value: QueryValue) {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function validPage(page: number, pageSize: number) {
  // Prisma offsets are signed 32-bit integers. Reject the whole value, including
  // decimals or a valid numeric prefix followed by invalid characters.
  return (
    Number.isSafeInteger(page) && page > 0 && (page - 1) * pageSize <= maxOffset
  );
}

export function getPageParam(value: QueryValue) {
  const raw = getSearchTerm(value);
  if (!/^\d+$/.test(raw)) return 1;
  const page = Number(raw);
  return validPage(page, defaultPageSize) ? page : 1;
}

export function getPagination(
  requestedPage: number,
  pageSize = defaultPageSize,
) {
  const page = validPage(requestedPage, pageSize) ? requestedPage : 1;
  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    take: pageSize,
  };
}

export function getTotalPages(totalCount: number, pageSize = defaultPageSize) {
  return Math.max(1, Math.ceil(totalCount / pageSize));
}

export function buildPageHref({
  page,
  pathname,
  searchParams,
}: {
  page: number;
  pathname: string;
  searchParams: Record<string, string>;
}) {
  const params = new URLSearchParams(searchParams);

  if (page <= 1) {
    params.delete("page");
  } else {
    params.set("page", page.toString());
  }

  const query = params.toString();

  return query ? `${pathname}?${query}` : pathname;
}
