import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

export function assertObjectId(id, label = 'ID') {
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, `Invalid ${label}`);
  }
}

export function requireFields(body, fields) {
  const missing = fields.filter((field) => {
    const val = body?.[field];
    return val === undefined || val === null || (typeof val === 'string' && val.trim() === '');
  });

  if (missing.length > 0) {
    throw new ApiError(400, `Missing required fields: ${missing.join(', ')}`);
  }
}
