interface PaginationResponse<T> {
  rows: T[];
  pagination: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    perPage: number;
  };
}

export const getPagination = (
  page: number | undefined,
  size: number | undefined,
  defaultLimit: number = 10
): { limit: number; offset: number } => {
  // Ensure page is a valid number, fallback to 1 if not
  const pageNumber = page && !isNaN(+page) ? +page : 1;

  // Ensure size is a valid number, fallback to defaultLimit if not
  const sizeNumber = size && !isNaN(+size) ? +size : defaultLimit;

  // Set limit and offset based on valid page and size values
  const limit = sizeNumber > 0 ? +sizeNumber : +defaultLimit;
  const offset = +(pageNumber > 0 ? pageNumber - 1 : 0) * limit;

  return { limit, offset };
};

export const getPaginationData = <T>(
  data: { count: number; rows: T[] },
  page: number | undefined,
  limit: number
): PaginationResponse<T> => {
  const { count: totalItems, rows } = data;
  const currentPage = page ? +page : 1;
  const totalPages = Math.ceil(totalItems / limit);

  return {
    rows,
    pagination: { totalItems, totalPages, currentPage, perPage: limit },
  };
};
