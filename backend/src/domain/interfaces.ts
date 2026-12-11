import { AuthTokenPayload, BookingWithEvent, EventRecord, UserRecord, UserRole } from './types';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventInput = Partial<CreateEventInput>;

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export interface IUserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  create(data: CreateUserInput): Promise<UserRecord>;
}

export interface IEventRepository {
  findById(id: string): Promise<EventRecord | null>;
  findByCode(eventCode: string): Promise<EventRecord | null>;
  findAll(options?: { after?: Date }): Promise<EventRecord[]>;
  search(filters: EventSearchFilters, options?: { after?: Date }): Promise<EventRecord[]>;
  create(data: CreateEventInput): Promise<EventRecord>;
  update(id: string, data: UpdateEventInput): Promise<EventRecord>;
  delete(id: string): Promise<void>;
  addSeats(id: string, seats: number): Promise<EventRecord>;
}

export interface CreateBookingAtomicInput {
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
}

export interface CancelBookingAtomicInput {
  bookingId: string;
  eventId: string;
  tickets: number;
}

export interface IBookingRepository {
  createBookingWithSeatDecrement(input: CreateBookingAtomicInput): Promise<BookingWithEvent>;
  findByIdWithEvent(id: string): Promise<BookingWithEvent | null>;
  findByUserIdWithEvent(userId: string): Promise<BookingWithEvent[]>;
  cancelBookingWithSeatRestore(input: CancelBookingAtomicInput): Promise<BookingWithEvent>;
}

export interface IPasswordHasher {
  hash(plainText: string): Promise<string>;
  compare(plainText: string, hash: string): Promise<boolean>;
}

export interface ITokenService {
  sign(payload: AuthTokenPayload): string;
  verify(token: string): AuthTokenPayload;
}

export interface IClock {
  now(): Date;
}
