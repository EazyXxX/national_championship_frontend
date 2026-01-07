import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/shared/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 dark:text-white",
        destructive:
          "bg-destructive/60 text-white shadow-xs hover:bg-destructive/70 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60 dark:hover:bg-destructive/70",
        outline:
          "border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground bg-input/30 border-input hover:bg-input/50",
        sameOutline:
          "border bg-input/30 border-[#cccccc8c] hover:bg-[#cccccc23] bg-transparent",
        secondary:
          "bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80",
        ghost:
          "hover:bg-[#cccccc51] dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 hover:underline",
        headerButton:
          "md:ml-6 xl:ml-0 text-black dark:text-black bg-[var(--common-white)] hover:text-black hover:bg-[var(--common-white-80)]",
        headerButtonAlt:
          "md:ml-6 xl:ml-0 text-black dark:text-black bg-[var(--common-white)] hover:text-black hover:bg-[var(--common-white-80)] bg-[var(--judge-button-bg)] hover:bg-[var(--judge-button-bg-hover)] text-white dark:text-white",
        headerButtonBoth:
          "md:ml-6 xl:ml-0 text-black bg-primary dark:text-black bg-blue-100 hover:text-black hover:bg-blue-200 dark:text-white dark:bg-blue-900 dark:hover:bg-blue-800 border border-grey dark:border-black",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        icon: "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
