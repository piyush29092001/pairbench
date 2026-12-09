import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { TOKEN_KEY, getToken } from '../config/axios';

export const UserContext = createContext(null);

export const UserProvider = ({ children }) => {
    const [ user, setUser ] = useState(null);
    // 'checking' until we know whether a stored token is still valid
    const [ status, setStatus ] = useState(getToken() ? 'checking' : 'ready');

    useEffect(() => {
        if (!getToken()) return;
        api.get('/users/profile')
            .then(res => setUser(res.data.user))
            .catch(() => localStorage.removeItem(TOKEN_KEY))
            .finally(() => setStatus('ready'));
    }, []);

    const signIn = useCallback(({ token, user }) => {
        localStorage.setItem(TOKEN_KEY, token);
        setUser(user);
    }, []);

    const signOut = useCallback(async () => {
        try { await api.post('/users/logout'); } catch { /* token may already be invalid */ }
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
    }, []);

    return (
        <UserContext.Provider value={{ user, setUser, status, signIn, signOut }}>
            {children}
        </UserContext.Provider>
    );
};

export const useUser = () => useContext(UserContext);
