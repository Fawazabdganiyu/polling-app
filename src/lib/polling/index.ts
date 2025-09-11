/**
 * Main exports for the polling system
 * Clean interface for importing services and types
 */

// Services
export {
  AuthService,
  createAuthService,
  NetworkError,
  AuthenticationError,
} from "../services/auth.service";
export { PollService } from "../services/poll.service";
export { VotingService } from "../services/voting.service";
export { ValidationService } from "../services/validation.service";

// Repositories (usually not imported directly in components)
export { PollRepository } from "../repositories/poll.repository";
export { PollOptionsRepository } from "../repositories/poll-options.repository";
export { VotesRepository } from "../repositories/votes.repository";

// Types
export type {
  PollWithOptions,
  PollOption,
} from "../repositories/poll.repository";
export type { ServiceResult } from "../services/poll.service";
export type { AuthenticatedUser } from "../services/auth.service";

// Utilities
export * from "../poll-utils";
