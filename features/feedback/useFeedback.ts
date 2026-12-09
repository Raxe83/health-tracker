import { useSyncExternalStore } from 'react';

import { getDialog, getToast, subscribeFeedback } from './feedback';

export const useCurrentDialog = () => useSyncExternalStore(subscribeFeedback, getDialog);
export const useCurrentToast = () => useSyncExternalStore(subscribeFeedback, getToast);
