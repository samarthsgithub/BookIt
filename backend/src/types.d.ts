import type { Event, Organization } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      /** Set by requireOrg. */
      org?: Pick<Organization, 'id' | 'name' | 'email'>;
      /** Set by requireAdmin. */
      adminId?: string;
      /** Set by loadOwnedEvent: an event that belongs to req.org. */
      event?: Event;
    }
  }
}

export {};
