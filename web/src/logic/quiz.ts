export interface QuizQuestion {
  type: 'mcq' | 'true_false';
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface QuizGrade {
  correct: number;
  total: number;
  percent: number;
}

/**
 * Grades answered questions. Returns undefined when there is nothing gradable, so an empty quiz
 * is never recorded as 0% (audit E-11). Unanswered questions count as wrong.
 */
export function gradeQuiz(questions: readonly QuizQuestion[], answers: ReadonlyMap<number, number>): QuizGrade | undefined {
  const gradable = questions.filter((q) => q.answerIndex >= 0 && q.answerIndex < q.options.length);
  if (gradable.length === 0) return undefined;
  let correct = 0;
  questions.forEach((q, i) => {
    if (q.answerIndex >= 0 && q.answerIndex < q.options.length && answers.get(i) === q.answerIndex) correct++;
  });
  return { correct, total: gradable.length, percent: Math.round((correct / gradable.length) * 100) };
}
