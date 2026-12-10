import { NextFunction, Request, Response } from 'express';
import { ZodTypeAny, z } from 'zod';

/**
 * Validates and replaces req.body with the parsed (trimmed, coerced) value.
 * Errors are thrown as ZodError and formatted by the error handler.
 */
export const validateBody =
  (schema: ZodTypeAny) => (req: Request, _res: Response, next: NextFunction) => {
    req.body = schema.parse(req.body ?? {});
    next();
  };

/** Express 5 makes req.query read-only, so query parsing happens inside the controller. */
export const parseQuery = <S extends ZodTypeAny>(schema: S, req: Request): z.infer<S> => schema.parse(req.query);
