import {
  LetterUnitInput,
  LetterUnitLetterInput,
  LetterUnitOutput,
  LetterUnitProgressOutput,
} from '@learn-english/english-contract';
import {
  adminProcedure,
  authedProcedure,
  publicProcedure,
  router,
} from '../trpc.js';

export const letterUnitsRouter = router({
  listPublished: publicProcedure
    .output(LetterUnitOutput.array())
    .query(({ ctx }) => ctx.cradle.letterUnitsService.listPublished()),

  listForAdmin: adminProcedure
    .output(LetterUnitOutput.array())
    .query(({ ctx }) => ctx.cradle.letterUnitsService.listForAdmin()),

  save: adminProcedure
    .input(LetterUnitInput)
    .output(LetterUnitOutput)
    .mutation(({ input, ctx }) => ctx.cradle.letterUnitsService.save(input)),

  getProgress: authedProcedure
    .output(LetterUnitProgressOutput)
    .query(async ({ ctx }) => ({
      completed: await ctx.cradle.letterUnitsService.getCompleted(ctx.user.id),
    })),

  complete: authedProcedure
    .input(LetterUnitLetterInput)
    .output(LetterUnitProgressOutput)
    .mutation(async ({ input, ctx }) => ({
      completed: await ctx.cradle.letterUnitsService.complete(
        ctx.user.id,
        input.letter,
      ),
    })),
});
