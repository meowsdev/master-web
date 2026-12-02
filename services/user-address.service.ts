import { apiClient } from '@/lib/axios';

interface UserAddress {
  id: string;
  addressText: string;
  isDefault: boolean;
}

/** The signed-in person's saved addresses (backend /user-address, own addresses only). */
export const userAddressService = {
  /**
   * Makes `addressText` the default address: updates the saved default if there is one, otherwise saves a new one.
   * Reads the real list first, because /auth/me may show the last order's address in place of a saved one.
   */
  saveDefault: async (addressText: string) => {
    const mine = (await apiClient.get<UserAddress[]>('/user-address/me')).data;
    const current = mine.find((address) => address.isDefault);
    if (current) return (await apiClient.patch<UserAddress>(`/user-address/${current.id}`, { addressText })).data;
    return (await apiClient.post<UserAddress>('/user-address', { addressText, isDefault: true })).data;
  },
};
