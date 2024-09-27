import { useRef, useState } from "react";
import Connector, { type HandlerInput, Logger } from "@tableau/taco-toolkit";

export interface ConnectorState<T> extends _ConnectorState {
  handleConnectorSubmit: (handlerInputs: HandlerInput<T>[]) => void;
}

export interface _ConnectorState {
  isConnectorSubmitting: boolean;
  isConnectorInitializing: boolean;
  errorMessage?: string;
}

export const useConnector = <T>(): ConnectorState<T> => {
  const [connectorState, setConnectorState] = useState<_ConnectorState>({
    isConnectorInitializing: true,
    isConnectorSubmitting: false,
  });

  const [connector] = useState<Connector>(
    () =>
      new Connector(
        () => {
          Logger.info("Connector initialized.");
          setConnectorState({ ...connectorState, isConnectorInitializing: false });
        },
        (_: Connector, error: Error) => {
          Logger.error(`Connector initialization error: ${error.message}`);
          setConnectorState({ ...connectorState, errorMessage: error.message, isConnectorInitializing: false });
        },
      ),
  );

  const submittingRef = useRef(false);

  function handleConnectorSubmit(handlerInputs: HandlerInput[]): void {
    if (connectorState.isConnectorSubmitting || submittingRef.current) {
      Logger.warn("Connector is submitting...");
      return;
    }

    submittingRef.current = true;
    setConnectorState({ ...connectorState, isConnectorSubmitting: true });

    connector.handlerInputs = handlerInputs;
    Logger.info(`Submitting... ${JSON.stringify(connector)}`);

    try {
      void connector.submit(); // don't await for submit because then nothing after this line will be executed
      Logger.info("Submission successfully completed.");
    } catch (error) {
      Logger.error(`There was an error during submission: ${error}`);
      setConnectorState({ ...connectorState, errorMessage: error.message, isConnectorSubmitting: false });
    }
  }

  return {
    ...connectorState,
    handleConnectorSubmit,
  };
};

export default useConnector;
