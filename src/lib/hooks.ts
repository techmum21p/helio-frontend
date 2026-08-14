import { useQuery, useMutation } from "@tanstack/react-query";
import {
  getMunicipalities,
  getMunicipality,
  getScoreBreakdown,
  getProvinceReport,
  postChat,
} from "./api";
import type { ChatMessage } from "./types";

export function useMunicipalities() {
  return useQuery({
    queryKey: ["municipalities"],
    queryFn: () => getMunicipalities(),
    staleTime: 600_000,
  });
}

export function useMunicipality(id: number | null) {
  return useQuery({
    queryKey: ["municipality", id],
    queryFn: () => getMunicipality(id as number),
    enabled: id != null,
  });
}

export function useScoreBreakdown(id: number | null) {
  return useQuery({
    queryKey: ["score-breakdown", id],
    queryFn: () => getScoreBreakdown(id as number),
    enabled: id != null,
  });
}

export function useProvinceReport(province: string | null) {
  return useQuery({
    queryKey: ["province-report", province],
    queryFn: () => getProvinceReport(province as string),
    enabled: province != null,
    retry: false,
  });
}

export function useChat() {
  return useMutation({
    mutationFn: (payload: { message: string; history: ChatMessage[] }) =>
      postChat({ message: payload.message, history: payload.history, run_id: "" }),
  });
}
