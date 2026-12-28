-- Run in a single transaction. Readers work without these planner hints.
SET LOCAL lock_timeout = '3s';
DROP STATISTICS IF EXISTS "Opportunity_match_cost_stat",
  "Opportunity_match_remote_stat", "Opportunity_match_state_stat";
