# Rollout: dating every practice (`activity_days`)

Migration `libs/ts/db/migrations/0005_add_activity_days.sql` adds one table
and fills it from the dates already stored. It does not change or delete
existing data.

## Order matters: database first, then merge

The new BFF writes to `activity_days` on every answer. Nothing runs
migrations automatically, and a push to `main` deploys the BFF (Cloud
Build). If the code goes out first, saving answers and the admin user list
fail until the table exists. The old BFF ignores the new table, so it is
safe to migrate while it is still running.

1. In Neon, create a branch (or note a restore point) as a backup.
2. Check that `DATABASE_URL_UNPOOLED` in `apps/english/bff/.env` is the
   production database, the one Cloud Run uses.
3. Run `pnpm db:migrate`.
4. Run the check below.
5. Merge `fix/activity-dates` into `main` and push.
6. After the BFF deploys, run the `INSERT ... ON CONFLICT` statement at the
   end of the migration once more in Neon's SQL editor. It picks up dated
   practice saved by the old BFF between steps 3 and 5.

## Check

```sql
SELECT count(*) AS rows, count(DISTINCT user_id) AS users,
       min(day) AS first_day, max(day) AS last_day
FROM activity_days;
```

## Limits of the backfill

- Answers that were never dated cannot be recovered. The admin page keeps
  showing "unknown date" for an account that only has those.
- A word kept only its latest answer date, so some older practice days are
  missing from the history.
- Word-level progress (weak words, words practiced) still needs a word id,
  so answers to the bundled list are dated but not counted there.

## Rolling back

Revert the merge. The table can stay; the old code ignores it.
