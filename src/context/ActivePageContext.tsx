import { createContext, useContext } from 'react';

export type ActivePageContextValue = {
  activeContentId: string | null;
};

export const ActivePageContext = createContext<ActivePageContextValue>({
  activeContentId: null,
});

export const useActivePage = (myContentId: string): boolean => {
  const { activeContentId } = useContext(ActivePageContext);
  return activeContentId === myContentId;
};
