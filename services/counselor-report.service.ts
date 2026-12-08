import { apiClient } from '@/lib/axios';
import type { CounselorReport } from '@/types/counselor-report.types';

/** month: "YYYY-MM", or left out for all time. */
export const counselorReportService = {
  /** The signed-in counselor's own report. */
  mine: async (month?: string) => (await apiClient.get<CounselorReport>('/counselor/me/report', { params: month ? { month } : {} })).data,
  /** Admin: any counselor's report. */
  forCounselor: async (counselorId: string, month?: string) =>
    (await apiClient.get<CounselorReport>(`/admin/order-counselors/${counselorId}/report`, { params: month ? { month } : {} })).data,
};
