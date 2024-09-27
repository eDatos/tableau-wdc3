import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@app/lib/utils";

const sectionTitleVariants = cva("w-full", {
  variants: {
    variant: {
      section: "mb-2 mt-4 rounded bg-darkblue-100 px-2.5 py-1.5 text-white-100",
      subsection: "",
    },
  },
  defaultVariants: {
    variant: "section",
  },
});

interface FormSectionProps extends React.HTMLAttributes<HTMLDivElement> {
  children: [React.ReactElement<typeof FormSectionTitle>, React.ReactElement<typeof FormSectionContent>];
}

interface FormSectionTitleProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof sectionTitleVariants> {
  children?: string | React.ReactElement | null;
}

interface FormSectionContentProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
}

export function FormSection({ className, children }: FormSectionProps) {
  return <div className={cn("flex flex-col gap-1", className)}>{children}</div>;
}

export function FormSectionTitle({ className, variant, children }: FormSectionTitleProps) {
  const Heading = variant === "subsection" ? "h3" : "h2";
  return (
    <div role="heading" className={cn(sectionTitleVariants({ variant }), className)}>
      <Heading>{children}</Heading>
    </div>
  );
}

export function FormSectionContent({ className, children }: FormSectionContentProps) {
  return <div className={cn("px-2.5", className)}>{children}</div>;
}
