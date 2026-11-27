import { useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getMunicipalities,
  getMunicipality,
  getScoreBreakdown,
  getProvinceReport,
  postChat,
  getChatHistory,
  fetchConversationSummaries,
} from "./api";
import { pruneConversationIds } from "./conversation";
import type { MunicipalitySummary } from "./types";

export function useMunicipalities() {
  return useQuery({
    queryKey: ["municipalities"],
    queryFn: () => getMunicipalities(),
    // Short-lived on purpose: the backend lazily (re-)synthesizes scores
    // on-demand (see useMunicipality below) and offline batch re-scoring
    // runs can land in the DB at any time, so this list needs to notice
    // without the user having to reload the page. Refetches on a 60s
    // interval and on window refocus (React Query's default) rather than
    // sitting fresh for a long staleTime.
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
}

export function useMunicipality(id: number | null) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["municipality", id],
    queryFn: () => getMunicipality(id as number),
    enabled: id != null,
  });

  // Opening a detail panel can trigger the backend's lazy re-synthesis
  // (app/services/refresh.py::maybe_refresh_assessment), which updates
  // this municipality's score in the DB immediately. Patch that fresher
  // row straight into the cached bulk list so the map dot/list row/tier
  // update right away instead of waiting on useMunicipalities' own
  // refetch cadence.
  useEffect(() => {
    if (!query.data) return;
    const fresh = query.data;
    queryClient.setQueryData<MunicipalitySummary[]>(["municipalities"], (old) =>
      old?.map((m) => (m.municipality_id === fresh.municipality_id ? fresh : m))
    );
  }, [query.data, queryClient]);

  return query;
}

// Selecting a province is a signal the user is about to look closely at
// every municipality in it, so eagerly trigger the backend's lazy
// re-synthesis (app/services/refresh.py::maybe_refresh_assessment) for
// every unscored one, instead of waiting for each to be tapped
// individually. Cheap: it's a no-op for anything already assessed, so this
// only ever fires real LLM calls for municipalities that actually need one.
export function useReassessProvince(
  province: string | null,
  municipalities: MunicipalitySummary[] | undefined
) {
  const queryClient = useQueryClient();
  const municipalitiesRef = useRef(municipalities);
  useEffect(() => {
    municipalitiesRef.current = municipalities;
  }, [municipalities]);

  useEffect(() => {
    if (province == null) return;
    const rows = municipalitiesRef.current;
    if (!rows) return;
    const unscored = rows.filter((m) => m.province === province && m.assessment == null);
    for (const m of unscored) {
      getMunicipality(m.municipality_id)
        .then((fresh) => {
          queryClient.setQueryData<MunicipalitySummary[]>(["municipalities"], (old) =>
            old?.map((row) => (row.municipality_id === fresh.municipality_id ? fresh : row))
          );
        })
        .catch(() => {
          // best-effort — the muni just stays unscored until the next
          // regular refetch or a manual retry
        });
    }
  }, [province, queryClient]);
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
    mutationFn: (payload: { message: string; conversation_id: string }) =>
      postChat({ message: payload.message, conversation_id: payload.conversation_id }),
  });
}

export function useChatHistory(conversationId: string | null) {
  return useQuery({
    queryKey: ["chat-history", conversationId],
    queryFn: () => getChatHistory(conversationId as string),
    enabled: conversationId != null,
  });
}

// Summaries for the History panel. `enabled` should be true only while the
// panel is open; staleTime 0 means every open re-fetches, so a message sent a
// moment ago shows up. After each fetch, ids the server returned nothing for
// are pruned from localStorage — except `protectedId` (the current chat, which
// has no messages yet if it's brand new). Pruning only ever removes ids that
// were part of this very request, so a stale result can't delete newer chats.
export function useConversationSummaries(ids: string[], enabled: boolean, protectedId: string) {
  return useQuery({
    queryKey: ["conversation-summaries", ids],
    queryFn: async () => {
      const res = await fetchConversationSummaries(ids);
      const alive = new Set(res.conversations.map((c) => c.conversation_id));
      pruneConversationIds(ids.filter((id) => !alive.has(id) && id !== protectedId));
      return res;
    },
    enabled: enabled && ids.length > 0,
    staleTime: 0,
  });
}
