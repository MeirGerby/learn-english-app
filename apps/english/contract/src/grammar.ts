import { z } from 'zod';
const id = z.string().min(1).max(70);
const verb = z.number().int().min(0).max(99);
const lesson = z.number().int().min(0).max(11);
export const GrammarLesson = z.object({
  title: z.string().trim().min(1).max(100),
  body: z.string().trim().min(1).max(4000),
  prompt: z.string().trim().min(1).max(400),
  answer: z.string().trim().min(1).max(250),
  why: z.string().trim().min(1).max(600),
});
export const GrammarVersion = z.object({
  id: z.uuid(),
  series: z.uuid(),
  version: z.number(),
  status: z.enum(['draft', 'published', 'archived']),
  content: GrammarLesson,
});
export const GrammarEdit = z.discriminatedUnion('action', [
  z.object({ action: z.literal('archive'), id: z.uuid() }),
  z.object({
    action: z.enum(['publish', 'draft']),
    base: z.uuid().optional(),
    content: GrammarLesson,
  }),
]);
export const GrammarQuestion = z.object({
  id,
  skill: z.string(),
  text: z.string(),
  type: z.enum(['choice', 'input', 'order']),
  options: z.array(z.string()),
  verb: verb.optional(),
  hint: z.string().optional(),
});
export const GrammarCatalog = z.object({
  lessons: z.array(
    z.object({
      title: z.string(),
      body: z.string(),
      example: z.string(),
      translation: z.string(),
      ids: z.array(id),
    }),
  ),
  questions: z.array(GrammarQuestion),
  custom: z.array(
    z.object({ id, version: z.number(), title: z.string(), body: z.string() }),
  ),
});
export const GrammarFeedback = z.object({
  id,
  skill: z.string(),
  prompt: z.string(),
  value: z.string(),
  ok: z.boolean(),
  solution: z.string(),
  why: z.string(),
  at: z.number(),
  guided: z.boolean(),
});
export const GrammarRun = z.object({
  id: z.uuid(),
  title: z.string(),
  lesson: lesson.optional(),
  ids: z.array(id),
  answers: z.array(GrammarFeedback),
});
const dictionary = <T extends z.ZodType>(value: T) =>
  z.record(z.string(), value);
export const GrammarState = z.object({
  board: z
    .object({ pairs: z.array(verb).length(5), done: z.array(verb).max(5) })
    .optional(),
  done: z.array(lesson),
  marks: dictionary(z.enum(['known', 'unknown'])),
  active: dictionary(GrammarRun),
  daily: z
    .object({
      words: dictionary(
        z.object({
          step: z.number(),
          day: z.number(),
          due: z.number(),
          at: z.number(),
        }),
      ),
      stories: dictionary(z.number()),
    })
    .optional(),
  last: z.string().optional(),
  result: GrammarRun.optional(),
  review: dictionary(z.object({ step: z.number(), time: z.number() })),
  history: z.array(GrammarFeedback),
  counts: dictionary(z.object({ right: z.number(), total: z.number() })),
  lab: z.tuple([
    z.number().int().min(0).max(6),
    verb,
    z.number().int().min(0).max(2),
    z.number().int().min(0).max(11),
  ]),
});
export type GrammarState = z.infer<typeof GrammarState>;
export const emptyGrammar = (): GrammarState => ({
  done: [],
  marks: {},
  active: {},
  history: [],
  review: {},
  counts: {},
  lab: [2, 2, 0, 0],
});
export const GrammarAction = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('readStory'),
    letter: z.string().regex(/^[A-Z]$/),
  }),
  z.object({
    action: z.literal('dailyWord'),
    key: z.string().max(500),
    choice: z.string().min(1).max(250),
    previous: z.number().nullable(),
  }),
  z.object({
    action: z.literal('mark'),
    verb,
    mark: z.enum(['known', 'unknown', 'clear']),
  }),
  z.object({ action: z.literal('lab'), lab: GrammarState.shape.lab }),
  z.object({
    action: z.literal('start'),
    run: z.uuid(),
    lesson: lesson.optional(),
    title: z.string().trim().min(1).max(120),
    ids: z.array(id).min(1).max(50),
  }),
  z.object({
    action: z.literal('answer'),
    board: z.array(verb).length(5).optional(),
    event: z.uuid(),
    question: id,
    value: z.string().trim().min(1).max(250),
    session: z.uuid().optional(),
    index: z.number().int().min(0).max(49).optional(),
  }),
]);
export type GrammarAction = z.infer<typeof GrammarAction>;
export type GrammarQuestion = z.infer<typeof GrammarQuestion>;
export type GrammarRun = z.infer<typeof GrammarRun>;
export type GrammarFeedback = z.infer<typeof GrammarFeedback>;
export type GrammarVersion = z.infer<typeof GrammarVersion>;
export type GrammarCatalog = z.infer<typeof GrammarCatalog>;
export type GrammarEdit = z.infer<typeof GrammarEdit>;
export const GrammarSnapshot = z.object({
  revision: z.number(),
  state: GrammarState,
});
