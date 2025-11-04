import { useQuery } from "@apollo/client";
import { GET_ME } from "@/entities/user/model/queries";

export const useMe = (options?: any) => {
  return useQuery(GET_ME, {
    fetchPolicy: "cache-and-network", // Для SSR
    nextFetchPolicy: "cache-first",
    ssr: true,
    ...options,
  });
}
