import * as React from "react";

import { cn } from "@/shared/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground border-input flex h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow,border-color] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        "hover:border-foreground/25",
        "focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring",
        "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
        "[&::-webkit-contacts-auto-fill-button]:hidden [&::-webkit-credentials-auto-fill-button]:hidden",
        "[&:-webkit-autofill]:[-webkit-text-fill-color:var(--foreground)] [&:-webkit-autofill]:[caret-color:var(--foreground)]",
        "[&:-webkit-autofill]:!shadow-[inset_0_0_0_1000px_var(--background)]",
        "[&:-webkit-autofill:hover]:!shadow-[inset_0_0_0_1000px_var(--background)] [&:-webkit-autofill:focus]:!shadow-[inset_0_0_0_1000px_var(--background)] [&:-webkit-autofill:active]:!shadow-[inset_0_0_0_1000px_var(--background)]",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
