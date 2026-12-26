import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-[0.95rem] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--color-ring) focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-(--color-primary) text-(--color-primary-foreground) hover:bg-[color-mix(in_oklab,var(--color-primary)_86%,black)]",
        // The one thing to aim at on a learner screen. Use it once per page.
        aim: "bg-(--color-aim) text-(--color-aim-foreground) hover:bg-[color-mix(in_oklab,var(--color-aim)_88%,white)]",
        destructive:
          "bg-(--color-destructive) text-(--color-destructive-foreground) hover:opacity-90",
        outline:
          "border border-(--color-input) bg-(--color-card) hover:bg-(--color-accent) hover:text-(--color-accent-foreground)",
        secondary:
          "bg-(--color-secondary) text-(--color-secondary-foreground) hover:bg-[color-mix(in_oklab,var(--color-secondary)_92%,var(--color-primary))]",
        ghost: "hover:bg-(--color-accent) hover:text-(--color-accent-foreground)",
        link: "text-(--color-primary) underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 pt-0.5",
        sm: "h-8 rounded-md px-3 text-sm",
        lg: "h-12 px-6 pt-0.5 text-base",
        xl: "h-14 rounded-xl px-8 pt-1 text-lg",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp: React.ElementType = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
