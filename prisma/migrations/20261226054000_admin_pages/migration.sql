-- Partial indexes for authenticated reviews. Neither authorization decisions
-- nor membership lists are stored in the indexes. Apply in one transaction.
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '60s';

CREATE INDEX "Opportunity_admin_recent_idx" ON "Opportunity"
  ("updatedAt" DESC, id ASC) INCLUDE ("organizationId", status, type)
  WHERE visibility = 'PUBLIC_DIRECTORY';

-- Keep the moderation subset small. The reader still checks placeholder
-- status at the host, and computes title warnings across pages.
CREATE INDEX "Opportunity_admin_queue_idx" ON "Opportunity"
  ("updatedAt" DESC, id ASC) INCLUDE ("organizationId", status)
  WHERE visibility = 'PUBLIC_DIRECTORY'
    AND (status IN ('PENDING_APPROVAL', 'REJECTED') OR cardinality("moderationFlags") > 0);

-- Alphabetical browsing uses the prefix, then the full title and stable ID.
-- Substring searches use the plain title ordering so rare, out-of-order hits
-- do not require a random-access walk through the entire prefix index.
CREATE INDEX "Opportunity_admin_title_idx" ON "Opportunity" (left(title, 96))
  WHERE visibility = 'PUBLIC_DIRECTORY';
