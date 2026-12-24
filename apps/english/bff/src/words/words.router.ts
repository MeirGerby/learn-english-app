import { TRPCError } from '@trpc/server';
import {
  AccountMarks,
  UpdateMarks,
  MarkRows,
} from '@learn-english/english-contract';
import { ListWordsInput, WordOutput } from '@learn-english/english-contract';
import { z } from 'zod';
import { authedProcedure, publicProcedure, router } from '../trpc.js';

// רשימת המילים ציבורית. הסימונים האישיים זמינים לבעל החשבון בלבד.
export const wordsRouter = router({
  marks: authedProcedure
    .input(AccountMarks)
    .output(MarkRows)
    .query(({ ctx, input }) => {
      if (ctx.user.id !== input.userId)
        throw new TRPCError({ code: 'FORBIDDEN' });
      return ctx.cradle.wordsService.getMarks(ctx.user.id);
    }),
  updateMarks: authedProcedure
    .input(UpdateMarks)
    .output(z.void())
    .mutation(async ({ ctx, input }) => {
      if (ctx.user.id !== input.userId)
        throw new TRPCError({ code: 'FORBIDDEN' });
      await ctx.cradle.wordsService.updateMarks(ctx.user.id, input);
    }),
  listByCategory: publicProcedure
    .input(ListWordsInput)
    .output(z.array(WordOutput))
    .query(({ input, ctx }) =>
      ctx.cradle.wordsService.listByCategory(input.category),
    ),
});
