import React from "react";
import { createPortal } from "react-dom";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@app/components/ui/select";
import useDevMode from "@app/hooks/useDevMode";
import { Institute, InstituteContext } from "@app/InstituteContext";
import { cn } from "@app/lib/utils";

export function InstituteSelector({ showOnEdatosHeader }: { showOnEdatosHeader?: boolean }) {
  const devMode = useDevMode();
  const { institute, setInstitute } = React.useContext(InstituteContext);

  const component = (
    <Select
      defaultValue={institute}
      onValueChange={(value) => {
        setInstitute(value as Institute);
      }}
    >
      <SelectTrigger
        className={cn("w-52 border-gray-20 bg-white-100 text-gray-60", showOnEdatosHeader ? "" : "ml-auto")}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {devMode && (
          <SelectGroup>
            <SelectLabel>Entornos de prueba</SelectLabel>
            <SelectItem value="desarrollo">Desarrollo</SelectItem>
            <SelectItem value="demo">Demo</SelectItem>
            <SelectItem value="istac-pre">ISTAC PRE</SelectItem>
            <SelectItem value="ibestat-pre">IBESTAT PRE</SelectItem>
            <SelectItem value="iestadis-pre">IESTADIS PRE</SelectItem>
          </SelectGroup>
        )}
        <SelectGroup>
          {devMode && <SelectLabel>Entornos de producción</SelectLabel>}
          <SelectItem value="istac-pro">ISTAC</SelectItem>
          <SelectItem value="ibestat-pro">IBESTAT</SelectItem>
          <SelectItem value="iestadis-pro">IESTADIS</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  );

  if (showOnEdatosHeader) {
    return createPortal(component, document.querySelector("#edatos-custom-header")!);
  }

  return createPortal(component, document.querySelector("header")!);
}
