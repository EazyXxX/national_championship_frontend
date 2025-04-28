"use client";

import { useEffect, useState } from "react";
import { ThemeProvider } from "../features/theme/ThemeProvider";
import {
  ApolloClient,
  InMemoryCache,
  ApolloProvider,
  createHttpLink,
} from "@apollo/client";

export function Providers({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  const client = new ApolloClient({
    link: createHttpLink({
      uri: "http://localhost:5000/graphql",
      credentials: "same-origin",
    }),
    cache: new InMemoryCache(),
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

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
