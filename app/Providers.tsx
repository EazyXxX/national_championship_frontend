"use client";

import { useMemo } from "react";
import { ThemeProvider } from "../features/theme/ThemeProvider";
import {
  ApolloClient,
  InMemoryCache,
  ApolloProvider,
  createHttpLink,
  from,
} from "@apollo/client";
import { setContext } from "@apollo/client/link/context";
import { onError } from "@apollo/client/link/error";
import { GRAPHQL_URL } from "@/shared/config/api";

export function Providers({ children }: { children: React.ReactNode }) {
  const client = useMemo(() => {
    const httpLink = createHttpLink({
      uri: GRAPHQL_URL,
      credentials: "same-origin",
    });

    // Token injection interceptor
    const authLink = setContext((_, { headers }) => {
      // Безопасный доступ к localStorage только на клиенте
      if (typeof window === "undefined") {
        return { headers };
      }
      const token = localStorage.getItem("token");
      return {
        headers: {
          ...headers,
          authorization: token ? `Bearer ${token}` : "",
        },
      };
    });

    // Error handler
    const errorLink = onError(({ graphQLErrors, networkError }) => {
      if (graphQLErrors) {
        graphQLErrors.forEach(({ message }) =>
          console.log(`GraphQL error: ${message}`)
        );
      }
      if (networkError) console.log(`Network error: ${networkError.message}`);
    });

    return new ApolloClient({
      link: from([errorLink, authLink, httpLink]),
      cache: new InMemoryCache(),
      ssrMode: typeof window === "undefined",
    });
  }, []);

  return (
    <ApolloProvider client={client}>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        {children}
      </ThemeProvider>
    </ApolloProvider>
  );
}
