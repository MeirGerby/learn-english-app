export function isSentenceOrderCorrect(
  tokens: readonly string[],
  answerIds: readonly number[],
): boolean {
  if (answerIds.length !== tokens.length) return false;
  return answerIds.every((chipId, i) => tokens[chipId] === tokens[i]);
}

export function findNextHintChipId(
  tokens: readonly string[],
  bankIds: readonly number[],
  answerLength: number,
): number | undefined {
  const targetToken = tokens[answerLength];
  if (targetToken === undefined) return undefined;
  return bankIds.find((id) => tokens[id] === targetToken);
}
