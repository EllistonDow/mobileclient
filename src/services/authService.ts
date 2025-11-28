import axios from 'axios';

const client = axios.create({
  baseURL: process.env.EXPO_PUBLIC_MAGENTO_PROXY_URL ?? 'http://localhost:8787',
});

export type CustomerProfile = {
  id: number;
  email: string;
  firstname?: string;
  lastname?: string;
};

export const authService = {
  async login(username: string, password: string) {
    const response = await client.post<{ token: string }>('/auth/login', { username, password });
    return response.data.token;
  },
  async profile(token: string) {
    const response = await client.get<{ customer: CustomerProfile }>('/auth/profile', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data.customer;
  },
};
