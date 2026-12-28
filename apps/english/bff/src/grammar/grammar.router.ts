import {
  GrammarCatalog,
  GrammarSnapshot,
  GrammarAction,
  GrammarEdit,
  GrammarVersion,
} from '@learn-english/english-contract';
import { z } from 'zod';
import {
  router,
  publicProcedure,
  authedProcedure,
  adminProcedure,
} from '../trpc.js';
export const grammarRouter = router({
  catalog: publicProcedure
    .output(GrammarCatalog)
    .query(({ ctx }) => ctx.cradle.grammarService.catalog()),
  revision: authedProcedure
    .output(z.number())
    .query(({ ctx }) => ctx.cradle.grammarService.revision(ctx.user.id)),
  progress: authedProcedure
    .output(GrammarSnapshot)
    .query(({ ctx }) => ctx.cradle.grammarService.progress(ctx.user.id)),
  update: authedProcedure
    .input(GrammarAction)
    .output(GrammarSnapshot)
    .mutation(({ ctx, input }) =>
      ctx.cradle.grammarService.update(ctx.user.id, input),
    ),
  versions: adminProcedure
    .output(GrammarVersion.array())
    .query(({ ctx }) => ctx.cradle.grammarService.versions(ctx.user.id)),
  edit: adminProcedure
    .input(GrammarEdit)
    .output(z.boolean())
    .mutation(({ ctx, input }) =>
      ctx.cradle.grammarService.edit(ctx.user.id, input),
    ),
});
