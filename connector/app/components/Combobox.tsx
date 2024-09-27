"use client";
import React from "react";
import { useTranslation } from "react-i18next";
import { CaretSortIcon, CheckIcon } from "@radix-ui/react-icons";
import { Command as CommandPrimitive } from "cmdk";

import { Button } from "@app/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@app/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@app/components/ui/popover";
import { cn } from "@app/lib/utils";

type Value = string | null;

interface ComboboxProps {
  onChange: (value: Value) => void;
  disabled?: boolean;
  placeholder?: string;
  children: React.ReactNode;
  icon?: React.ReactElement;
  value?: string;
}

interface ComboboxItemProps {
  value: string;
  children?: string | React.ReactElement | null;
}

interface ComboboxContextType {
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  selectedValue: Value;
  setSelectedValue: React.Dispatch<React.SetStateAction<Value>>;
  onChange: (value: Value) => void;
  setLabel: React.Dispatch<React.SetStateAction<Value>>;
}

const ComboboxContext = React.createContext<ComboboxContextType | null>(null);

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export const Combobox = React.forwardRef<HTMLButtonElement, ComboboxProps>(
  ({ onChange, placeholder, children, disabled, icon, value: propValue = null }, ref) => {
    const { t } = useTranslation();
    const [open, setOpen] = React.useState(false);
    const [label, setLabel] = React.useState<Value>(null);
    const [selectedValue, setSelectedValue] = React.useState<Value>(propValue || null);

    React.useEffect(() => {
      const selectedChild = React.Children.toArray(children).find(
        (child): child is React.ReactElement => React.isValidElement(child) && child.props.value === selectedValue,
      );
      if (selectedChild) {
        setSelectedValue(propValue);
        setLabel(selectedChild.props.label || selectedChild.props.children);
      } else {
        setSelectedValue(null);
        setLabel(null);
      }
    }, [propValue, children]);

    return (
      <ComboboxContext.Provider
        value={{
          setOpen,
          setSelectedValue,
          setLabel,
          selectedValue,
          onChange,
        }}
      >
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild disabled={disabled}>
            <Button
              ref={ref}
              variant="form"
              role="combobox"
              aria-expanded={open}
              className={cn("w-full justify-between text-left", !selectedValue && "text-muted")}
            >
              {selectedValue ? label : t("components.combobox.placeholder")}
              {icon ? icon : <CaretSortIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="max-h-[--radix-popover-content-available-height] w-[--radix-popover-trigger-width] p-0">
            <Command
              filter={(value, search, keywords) => {
                const extendedValue = normalize(value + " " + keywords?.join(" "));
                return extendedValue.includes(normalize(search)) ? 1 : 0;
              }}
            >
              <CommandInput placeholder={placeholder} className="h-9" />
              <CommandEmpty>{t("components.combobox.empty")}</CommandEmpty>
              <CommandList>
                <CommandGroup>{children}</CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </ComboboxContext.Provider>
    );
  },
);
Combobox.displayName = "Combobox";

export const ComboboxItem = React.forwardRef<React.ElementRef<typeof CommandPrimitive.Item>, ComboboxItemProps>(
  ({ children, value }, ref) => {
    const context = React.useContext(ComboboxContext);
    if (!context) {
      throw new Error("ComboboxItem must be used within a Combobox");
    }
    const { setSelectedValue, selectedValue, onChange, setLabel, setOpen } = context;
    const label = typeof children === "string" ? children : children?.props.children;
    return (
      <CommandItem
        value={value}
        onSelect={(value) => {
          setOpen(false);
          setSelectedValue(value);
          setLabel(label);
          onChange(value);
        }}
        keywords={[label]}
        ref={ref}
      >
        <CheckIcon className={cn("mr-2 h-4 w-4", selectedValue === value ? "opacity-100" : "opacity-0")} />
        {children}
      </CommandItem>
    );
  },
);
