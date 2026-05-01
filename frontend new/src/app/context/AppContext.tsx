import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Contact, User } from '../types';
import { toast } from 'sonner';
import {
  clearAuthSession,
  getAuthToken,
  getStoredUser,
  requestJson,
  resolveMediaUrl,
  setAuthSession,
} from '../lib/api';

interface AppContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  contacts: Contact[];
  refreshContacts: () => Promise<void>;
  addContact: (contact: Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Contact>;
  updateContact: (id: string, updates: Partial<Contact>) => Promise<void>;
  deleteContact: (id: string) => Promise<void>;
  enrichContact: (id: string, mode?: 'all' | 'deep') => Promise<void>;
  simulateScan: (file: File) => Promise<Partial<Contact>>;
  isInitialLoading: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

function normalizeContact(card: any): Contact {
  return {
    id: String(card.id),
    user_id: card.user_id !== undefined ? String(card.user_id) : undefined,
    name: card.name || '',
    email: card.email || '',
    phone: card.phone || '',
    website: card.website || '',
    company: card.company || '',
    designation: card.designation || '',
    address: card.address || '',
    image_path: resolveMediaUrl(card.image_path || ''),
    extracted_text: card.extracted_text || '',
    enriched_data: card.enriched_data || {},
    createdAt: card.created_at || card.createdAt || new Date().toISOString(),
    updatedAt: card.updated_at || card.updatedAt || new Date().toISOString(),
  };
}

function defaultUserFromEmail(email: string): User {
  const name = email.split('@')[0] || email;
  return {
    id: email,
    email,
    name,
  };
}

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [authToken, setAuthTokenState] = useState('');

  useEffect(() => {
    const savedUser = getStoredUser<User>();
    const token = getAuthToken();

    if (savedUser && token) {
      setUser(savedUser);
      setAuthTokenState(token);
      void loadContacts(token);
    } else {
      setIsInitialLoading(false);
    }
  }, []);

  async function loadContacts(token: string) {
    try {
      const data = await requestJson<any[]>('/api/cards', { token });
      setContacts(data.map(normalizeContact));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load contacts');
      logout();
    } finally {
      setIsInitialLoading(false);
    }
  }

  const refreshContacts = async () => {
    if (!authToken) return;
    await loadContacts(authToken);
  };

  const login = async (email: string, password: string) => {
    const response = await requestJson<{ access_token: string; token_type: string }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });

    const nextUser = defaultUserFromEmail(email);
    setUser(nextUser);
    setAuthTokenState(response.access_token);
    setAuthSession(response.access_token, nextUser);
    toast.success('Logged in successfully');
    await loadContacts(response.access_token);
  };

  const register = async (name: string, email: string, password: string) => {
    await requestJson('/api/auth/register', {
      method: 'POST',
      body: { name, email, password },
    });

    const response = await requestJson<{ access_token: string; token_type: string }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });

    const nextUser = { id: email, email, name };
    setUser(nextUser);
    setAuthTokenState(response.access_token);
    setAuthSession(response.access_token, nextUser);
    toast.success('Account created');
    await loadContacts(response.access_token);
  };

  const logout = () => {
    setUser(null);
    setContacts([]);
    setAuthTokenState('');
    clearAuthSession();
    toast.success('Logged out');
  };

  const addContact = async (contactInfo: Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>) => {
    const created = await requestJson<any>('/api/cards', {
      method: 'POST',
      token: authToken,
      body: {
        name: contactInfo.name,
        email: contactInfo.email,
        phone: contactInfo.phone,
        website: contactInfo.website,
        company: contactInfo.company,
        designation: contactInfo.designation,
        address: contactInfo.address,
        extracted_text: contactInfo.extracted_text || '',
        image_path: contactInfo.image_path || '',
      },
    });

    const nextContact = normalizeContact(created);
    setContacts((prev) => [nextContact, ...prev.filter((contact) => contact.id !== nextContact.id)]);
    toast.success('Contact saved');
    return nextContact;
  };

  const updateContact = async (id: string, updates: Partial<Contact>) => {
    const updated = await requestJson<any>(`/api/cards/${id}`, {
      method: 'PATCH',
      token: authToken,
      body: {
        name: updates.name,
        email: updates.email,
        phone: updates.phone,
        website: updates.website,
        company: updates.company,
        designation: updates.designation,
        address: updates.address,
      },
    });

    const nextContact = normalizeContact(updated);
    setContacts((prev) => prev.map((contact) => (contact.id === nextContact.id ? nextContact : contact)));
    toast.success('Contact updated');
  };

  const deleteContact = async (id: string) => {
    await requestJson(`/api/cards/${id}`, {
      method: 'DELETE',
      token: authToken,
    });

    setContacts((prev) => prev.filter((contact) => contact.id !== id));
    toast.success('Contact deleted');
  };

  const enrichContact = async (id: string, mode: 'all' | 'deep' = 'all') => {
    await requestJson(`/api/enrich/${mode}/${id}`, {
      method: 'POST',
      token: authToken,
    });

    toast.info('Enrichment started');
    await new Promise((resolve) => setTimeout(resolve, 3500));
    await refreshContacts();
    toast.success('Enrichment refreshed');
  };

  const simulateScan = async (file: File): Promise<Partial<Contact>> => {
    const formData = new FormData();
    formData.append('file', file);

    const result = await requestJson<any>('/api/ocr/scan', {
      method: 'POST',
      token: authToken,
      formData,
    });

    return {
      name: result.name || '',
      email: result.email || '',
      phone: result.phone || '',
      website: result.website || '',
      company: result.company || '',
      designation: result.designation || '',
      address: result.address || '',
      image_path: resolveMediaUrl(result.image_path || ''),
      extracted_text: JSON.stringify(result, null, 2),
    };
  };

  return (
    <AppContext.Provider value={{
      user, login, register, logout, contacts, refreshContacts, addContact, updateContact, deleteContact, enrichContact, simulateScan, isInitialLoading
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
