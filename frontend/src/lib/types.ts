import type {
  EventCategory,
  EventMode,
  EventStatus,
  FieldType,
  LandingTemplate,
  RegistrationState,
  SectionType,
  Theme,
} from './validation';

export interface Organization {
  id: string;
  name: string;
  email: string;
  phone: string;
  logoUrl: string | null;
  description: string | null;
  createdAt: string;
}

export interface TicketCategory {
  id: string;
  name: string;
  description: string | null;
  capacity: number;
  registeredCount: number;
  position: number;
  isActive: boolean;
}

export interface EventSummary {
  id: string;
  slug: string;
  name: string;
  category: EventCategory;
  startsAt: string;
  endsAt: string;
  mode: EventMode;
  venueName: string | null;
  bannerUrl: string | null;
  status: EventStatus;
  registrationsClosed: boolean;
  isTakenDown: boolean;
  maxCapacity: number;
  registeredCount: number;
}

export interface EventDetail extends EventSummary {
  description: string;
  timezone: string;
  venueAddress: string | null;
  onlineUrl: string | null;
  organizerName: string;
  contactEmail: string;
  contactPhone: string | null;
  logoUrl: string | null;
  galleryUrls: string[];
  promoVideoUrl: string | null;
  registrationOpensAt: string;
  registrationClosesAt: string;
  takedownReason: string | null;
  ticketCategories: TicketCategory[];
  registrationState: RegistrationState;
}

export interface LandingSection {
  id?: string;
  type: SectionType;
  title: string;
  isVisible: boolean;
  // Shape depends on `type`; see lib/validation/landingSchema.ts
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  content: any;
}

export interface LandingPage {
  template: LandingTemplate;
  theme: Theme;
  heroHeading: string;
  heroSubheading: string | null;
  highlights: string[];
  sections: LandingSection[];
}

export interface FormField {
  id?: string;
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  placeholder: string | null;
  helpText: string | null;
  options: string[];
  validation: { minLength?: number | null; maxLength?: number | null; min?: number | null; max?: number | null } | null;
  isSystem: boolean;
}

export interface PublicTicket {
  id: string;
  name: string;
  description: string | null;
  capacity: number;
  seatsRemaining: number;
}

/** The event data the landing page renderer needs (public or preview). */
export interface LandingEvent {
  slug: string;
  name: string;
  description: string;
  category: EventCategory;
  startsAt: string;
  endsAt: string;
  mode: EventMode;
  venueName: string | null;
  venueAddress: string | null;
  organizerName: string;
  contactEmail: string;
  contactPhone: string | null;
  bannerUrl: string | null;
  logoUrl: string | null;
  galleryUrls: string[];
  promoVideoUrl: string | null;
  status: EventStatus;
  registrationOpensAt: string;
  registrationClosesAt: string;
  organization?: { name: string; logoUrl: string | null };
}

/** One card in the public events directory (GET /public/events). */
export interface PublicEventSummary {
  slug: string;
  name: string;
  category: EventCategory;
  startsAt: string;
  endsAt: string;
  mode: EventMode;
  venueName: string | null;
  bannerUrl: string | null;
  logoUrl: string | null;
  seatsRemaining: number;
  organization: { name: string };
}

export interface PublicEventsResponse {
  events: PublicEventSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PublicEventResponse {
  event: LandingEvent & { id: string };
  landingPage: LandingPage;
  formFields: FormField[];
  tickets: PublicTicket[];
  registrationState: RegistrationState;
}

export interface RegistrationRow {
  id: string;
  code: string;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone: string | null;
  status: string;
  createdAt: string;
  ticketCategory: { id: string; name: string };
}

export interface AnswerSnapshot {
  fieldId: string;
  key: string;
  label: string;
  type: FieldType;
  value: string | number | string[] | null;
}

export interface RegistrationDetail extends RegistrationRow {
  answers: AnswerSnapshot[];
}

export interface EventStats {
  totalRegistrations: number;
  maxCapacity: number;
  seatsRemaining: number;
  byTicket: { id: string; name: string; capacity: number; registered: number; remaining: number; isActive: boolean }[];
  overTime: { date: string; count: number }[];
}
