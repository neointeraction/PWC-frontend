import { apiClient } from './api';

export interface AskUsReceipt {
  id: string;
  submittedAt: string;
  replyTo: string; // the asker's login email
}

export const askUsService = {
  // POST /ask-us — students + counsellors only. 201 on success; 429 = rate limited
  // (5/hour), 502 = the email failed to send (must not show the success screen).
  submit: async (question: string): Promise<AskUsReceipt> => {
    const { data } = await apiClient.post<AskUsReceipt>('/ask-us', { question });
    return data;
  },
};
