const ITEM_CATEGORIES = [
  'Electronics',
  'Books & Notes',
  'Bags & Wallets',
  'ID & Cards',
  'Keys',
  'Clothing',
  'Accessories',
  'Other',
];

function getLocalTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return (
    parsed.getUTCFullYear() === y &&
    parsed.getUTCMonth() === m - 1 &&
    parsed.getUTCDate() === d
  );
}

function validateCreateItemPayload(body) {
  const errors = {};

  const rawType = typeof body?.type === 'string' ? body.type.trim().toLowerCase() : '';
  if (rawType !== 'lost' && rawType !== 'found') {
    errors.type = 'Type must be either Lost or Found.';
  }

  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  if (!title) {
    errors.title = 'Title is required.';
  } else if (title.length > 150) {
    errors.title = 'Title must be 150 characters or fewer.';
  }

  const description = typeof body?.description === 'string' ? body.description.trim() : '';
  if (!description) {
    errors.description = 'Description is required.';
  }

  const category = typeof body?.category === 'string' ? body.category.trim() : '';
  if (!category) {
    errors.category = 'Category is required.';
  } else if (category.length > 80) {
    errors.category = 'Category must be 80 characters or fewer.';
  }

  const location = typeof body?.location === 'string' ? body.location.trim() : '';
  if (!location) {
    errors.location = 'Location is required.';
  } else if (location.length > 150) {
    errors.location = 'Location must be 150 characters or fewer.';
  }

  const itemDate = typeof body?.item_date === 'string' ? body.item_date.trim() : '';
  if (!itemDate) {
    errors.item_date = 'Date is required.';
  } else if (!isValidIsoDate(itemDate)) {
    errors.item_date = 'Date must be a valid YYYY-MM-DD date.';
  } else if (itemDate > getLocalTodayString()) {
    errors.item_date = 'Date cannot be in the future.';
  }

  const rawHiddenDetail =
    typeof body?.hidden_detail === 'string' ? body.hidden_detail.trim() : '';

  if (rawType === 'found' && !rawHiddenDetail) {
    errors.hidden_detail =
      'Hidden detail is required for Found items (used to verify claims privately).';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors, data: null };
  }

  return {
    valid: true,
    errors: {},
    data: {
      type: rawType,
      title,
      description,
      category,
      location,
      item_date: itemDate,
      hidden_detail: rawType === 'found' ? rawHiddenDetail : rawHiddenDetail || null,
    },
  };
}

module.exports = {
  ITEM_CATEGORIES,
  getLocalTodayString,
  isValidIsoDate,
  validateCreateItemPayload,
};
