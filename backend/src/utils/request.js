export const parseJsonField = (value, fallback = null) => {
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value !== "string") return value;

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

export const toNumber = (value, fallback = undefined) => {
  if (value === undefined || value === null || value === "") return fallback;
  const number = Number(value);
  return Number.isNaN(number) ? fallback : number;
};

export const normalizeLocation = (payload = {}) => {
  const source = typeof payload === "string" ? parseJsonField(payload, {}) : payload;
  const lat = toNumber(source?.lat);
  const lng = toNumber(source?.lng);

  if (lat === undefined || lng === undefined) return undefined;

  return {
    lat,
    lng,
    accuracy: toNumber(source.accuracy),
    capturedAt: source.capturedAt ? new Date(source.capturedAt) : new Date()
  };
};

export const dateRangeFilter = (from, to) => {
  const filter = {};

  if (from) filter.$gte = new Date(from);
  if (to) {
    const end = new Date(to);
    end.setHours(23, 59, 59, 999);
    filter.$lte = end;
  }

  return Object.keys(filter).length ? filter : undefined;
};

export const getUploadedFile = (req, fieldName) => {
  const files = req.files || {};
  const value = files[fieldName];
  return Array.isArray(value) ? value[0] : value;
};
