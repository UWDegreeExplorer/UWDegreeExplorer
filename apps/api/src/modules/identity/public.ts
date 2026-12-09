/**
 * identity — public API for other modules.
 * Other modules import from here only, never from identity's internals.
 */
export {
  findAccount,
  isAdministrator,
  setAccountStatus,
  endAllSessions,
  type AccountStatus,
} from "./application/accounts";
