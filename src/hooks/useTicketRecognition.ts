import { useMutation } from '@tanstack/react-query';

import { recognizeTicketApi } from '@/src/api/tickets';

import type { RecognizeTicketFile } from '@/src/api/ts/api';

export function useTicketRecognition() {
  return useMutation({
    mutationFn: ({ file, signal }: { file: RecognizeTicketFile; signal?: AbortSignal }) =>
      recognizeTicketApi(file, signal),
  });
}
