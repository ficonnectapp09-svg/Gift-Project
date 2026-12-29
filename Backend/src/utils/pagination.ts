import { FilterQuery, Model, PopulateOptions } from 'mongoose';

export interface PaginationOptions {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  allowedSortFields?: string[];
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export async function paginateQuery<T>(
  model: Model<T>,
  filter: FilterQuery<T>,
  options: PaginationOptions = {},
  populate?: PopulateOptions | PopulateOptions[],
  select?: string
): Promise<PaginatedResult<T>> {
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(options.limit) || 20));
  const skip = (page - 1) * limit;

  const allowedFields = options.allowedSortFields ?? ['createdAt', 'updatedAt'];
  const requestedSort = options.sortBy && allowedFields.includes(options.sortBy)
    ? options.sortBy
    : 'createdAt';
  const sortDirection = options.sortOrder === 'asc' ? 1 : -1;

  let query = model
    .find(filter)
    .sort({ [requestedSort]: sortDirection })
    .skip(skip)
    .limit(limit);

  if (select) {
    query = query.select(select);
  }
  if (populate) {
    query = query.populate(populate);
  }

  const [items, total] = await Promise.all([query.lean() as Promise<T[]>, model.countDocuments(filter)]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  };
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
