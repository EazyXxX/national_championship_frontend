import { Button } from "./button";
import { ComponentPropsWithoutRef, forwardRef } from "react";
import { cva, VariantProps } from "class-variance-authority";

const linkStyles = cva(
  "underline transition-all duration-300 p-2 font-normal",
  {
    variants: {
      variant: {
        default:
          "text-black hover:no-underline hover:text-gray-700 dark:hover:text-gray-200",
        light: "text-white hover:no-underline hover:text-gray-300",
        primary: "text-blue-500 hover:no-underline hover:text-blue-700",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

type LinkProps = ComponentPropsWithoutRef<"a"> &
  VariantProps<typeof linkStyles>;

const UnderlinedLink = forwardRef<HTMLAnchorElement, LinkProps>(
  ({ href, children, variant = "default", className, ...props }, ref) => {
    return (
      <Button
        variant="link"
        asChild
        className={`${linkStyles({ variant })} ${className}`}
      >
        <a href={href} ref={ref} {...props}>
          {children}
        </a>
      </Button>
    );
  },
);

UnderlinedLink.displayName = "UnderlinedLink";

export default UnderlinedLink;
