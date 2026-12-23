import { createContext, useContext } from 'react';

export const Session = createContext<{ signOut: () => Promise<void> }>({ signOut: async () => {} });
export const useSession = () => useContext(Session);
