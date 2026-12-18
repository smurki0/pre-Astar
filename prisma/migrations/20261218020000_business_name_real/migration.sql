-- Real brand name for Google site-name/titles (was template "Astar - استآر").
UPDATE "Setting" SET "value" = 'ASTAR | أبو أنس', "updatedAt" = NOW()
  WHERE "key" = 'business_name' AND ("value" LIKE '%استآر%' OR "value" = 'Astar');
