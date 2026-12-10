import slugify from 'slugify';
import { customAlphabet } from 'nanoid';

export const toSlug = (value: string) =>
  slugify(value, { lower: true, strict: true, trim: true }).slice(0, 70).replace(/-+$/, '') || 'event';

/** Registration codes: no 0/O/1/I so they are easy to read aloud. 8 chars of 32 = 2^40 combinations. */
const codeAlphabet = customAlphabet('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', 8);
export const generateRegistrationCode = () => `EVT-${codeAlphabet()}`;
