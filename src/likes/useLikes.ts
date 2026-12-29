import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { likeApi } from "../api/services";
import { useAuth } from "../auth/AuthContext";
import { guestLikes, saveGuestLikes, useGuestLikes, withLike } from "./likes";

const CHANGE = ["likes", "change"];

const mine = queryOptions({
  queryKey: ["account", "likes"],
  queryFn: async () => {
    const collected = guestLikes();
    if (collected.length === 0) return likeApi.list();
    const all = await likeApi.merge(collected);
    saveGuestLikes([]);
    return all;
  },
  staleTime: 60_000,
});

/** Liked products, newest first: of the account, the same as in the app, or of this browser for a guest. */
export function useLikes() {
  const { isLoggedIn } = useAuth();
  const queries = useQueryClient();
  const guest = useGuestLikes();
  const { data, isError, refetch } = useQuery({ ...mine, enabled: isLoggedIn });

  const change = useMutation({
    mutationKey: CHANGE,
    // One after another, so that quick taps reach the server in their order.
    scope: { id: "likes" },
    mutationFn: async ({ id, liked }: { id: number; liked: boolean }) => {
      await queries.ensureQueryData(mine);
      return likeApi.set(id, liked);
    },
    // The heart changes at once.
    onMutate: async ({ id, liked }) => {
      if (!queries.getQueryData(mine.queryKey)) return;
      await queries.cancelQueries({ queryKey: mine.queryKey });
      queries.setQueryData(mine.queryKey, (now) => now && withLike(now, id, liked));
    },
    // An answer in the middle of several taps doesn't know about the later ones.
    onSuccess: (all) => {
      if (isLast()) queries.setQueryData(mine.queryKey, all);
    },
    onError: () => {
      if (isLast()) void queries.invalidateQueries({ queryKey: mine.queryKey });
    },
  });
  const isLast = () => queries.isMutating({ mutationKey: CHANGE }) === 1;

  const ids = isLoggedIn ? (data ?? guest) : guest;
  return {
    ids,
    isLoading: isLoggedIn && !data && !isError,
    isError: isLoggedIn && !data && isError,
    refetch,
    toggle: (id: number) => {
      const liked = !ids.includes(id);
      if (isLoggedIn) change.mutate({ id, liked });
      else saveGuestLikes(withLike(guestLikes(), id, liked));
    },
  };
}
