import { request } from '@/src/api/client';

import type { RecognizeTicketFile, TicketRecognitionResponse } from './ts/api';

export async function recognizeTicketApi(
  file: RecognizeTicketFile,
  signal?: AbortSignal,
): Promise<TicketRecognitionResponse> {
  const form = new FormData();
  const name = file.name ?? 'ticket-image.jpg';
  const type = file.type ?? 'image/jpeg';
  if (file.blob) form.append('image', file.blob, name);
  else form.append('image', { uri: file.uri, name, type } as unknown as Blob);
  const { data } = await request<TicketRecognitionResponse>({
    path: '/api/v1/tickets/recognize',
    method: 'POST',
    data: form,
    signal,
  });
  return data;
}
