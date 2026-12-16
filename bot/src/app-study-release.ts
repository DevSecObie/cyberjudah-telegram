/** Versioned serving policy, not a trained-weight registry. Provider-managed model
 * revisions are outside this repository; any new model needs evaluation before promotion. */
export const APP_STUDY_RELEASE = {
  version: 'teacher-grounded-study-v6-thorough',
  trainingEnabled: false,
  approvedModels: ['@cf/google/gemma-4-26b-a4b-it', '@cf/deepseek-ai/deepseek-v4.1-flash-1017'],
  uiContract: 'study-v1',
  maxSupplementarySearches: 6,
  maxEvidenceSources: 24,
  maxDisplayedSources: 12,
  privateDataToolsEnabled: false,
  purchaseToolsEnabled: false,
} as const;
