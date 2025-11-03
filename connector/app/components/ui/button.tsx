import * as React from "react";
import { useTranslation } from "react-i18next";
import { ReloadIcon } from "@radix-ui/react-icons";
import { Slot, Slottable } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@app/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1 rounded border px-2 py-1 text-sm font-light ring-offset-white-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black-100 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "border-darkblue-100 bg-white-100 uppercase text-darkblue-100 hover:bg-darkblue-25",
        accent: "border-green-100 bg-white-100 uppercase text-green-100 hover:bg-green-25",
        form: "border-darkblue-100 bg-white-100 font-normal text-gray-60 shadow-sm hover:bg-gray-5",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, loading = false, children, disabled, variant, asChild = false, ...props }, ref) => {
    const { t } = useTranslation();
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, className }))} ref={ref} disabled={loading || disabled} {...props}>
        {loading && <ReloadIcon className="mr-2 h-4 w-4 animate-spin" />}
        <Slottable>{loading ? t("messages.loading") : children}</Slottable>
      </Comp>
    );
  },
);

export { Button, buttonVariants };
