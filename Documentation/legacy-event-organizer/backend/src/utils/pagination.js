export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function paginateQuery(model, filter, options = {}, populate = []) {
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(options.limit) || 10));
  const allowed = options.allowedSortFields || ['createdAt', 'updatedAt'];
  const sortBy = allowed.includes(options.sortBy) ? options.sortBy : allowed[0];
  const sortOrder = options.sortOrder === 'asc' ? 1 : -1;

  let query = model.find(filter).sort({ [sortBy]: sortOrder }).skip((page - 1) * limit).limit(limit);
  for (const pop of populate) {
    query = query.populate(pop);
  }

  const [items, total] = await Promise.all([query.lean(), model.countDocuments(filter)]);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return { items, total, page, limit, totalPages };
}
