-- Make normalized cost, format and state selectivity available to the
-- planner without adding indexes or changing the meaning of a filter.
-- Apply as one transaction during a quiet maintenance window.
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '90s';

CREATE STATISTICS "Opportunity_match_cost_stat"
  ON (lower(btrim(coalesce("paidStatus",'')))) FROM "Opportunity";
CREATE STATISTICS "Opportunity_match_remote_stat"
  ON (lower(btrim("remoteType"))) FROM "Opportunity";
CREATE STATISTICS "Opportunity_match_state_stat"
  ON (lower(btrim(state))) FROM "Opportunity";

ANALYZE "Opportunity";
