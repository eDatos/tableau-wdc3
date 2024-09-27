import Connector from "@tableau/taco-toolkit";

export let CONNECTOR_INITIALIZED = false;

export const CONNECTION = new Connector(() => {
  CONNECTOR_INITIALIZED = true;
});
