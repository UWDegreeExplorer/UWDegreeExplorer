/**
 * catalog — public API for other modules.
 * Other modules import from here only, never from catalog's internals.
 */
export { fetchUWFlowRatings, fetchUWFlowProfRatings } from "./infrastructure/uwflow-ratings";
