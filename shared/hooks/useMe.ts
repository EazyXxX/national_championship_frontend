import { useQuery } from "@apollo/client";
import { GET_ME } from "@/entities/user/model/queries";

export const useMe = (options?: any) => {
  return useQuery(GET_ME, {
    fetchPolicy: "cache-first",
    nextFetchPolicy: "cache-first",
    ...options,
  });
}
