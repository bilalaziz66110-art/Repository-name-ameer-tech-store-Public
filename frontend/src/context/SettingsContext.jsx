import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';

const SettingsContext = createContext({});

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState({
    shop_name: 'Ameer Tech Store',
    currency_symbol: '₨',
    currency_code: 'PKR',
    address: '',
    phone: '',
    invoice_footer: 'Thank you for your business!'
  });

  useEffect(() => {
    api.get('/settings').then(res => {
      if (res.data?.id) setSettings(res.data);
    }).catch(() => {});
  }, []);

  const fmt = (amount) => `${settings.currency_symbol}${Number(amount || 0).toLocaleString('en-PK', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

  return (
    <SettingsContext.Provider value={{ settings, setSettings, fmt }}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);
