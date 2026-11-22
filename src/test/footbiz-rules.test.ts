import { describe, expect, it } from 'vitest';
import { initialData, roles, financialTotals } from '@/lib/footbiz/data';
import { addCartItem, checkoutData, nextBonusStatus } from '@/lib/footbiz/rules';
describe('règles FOOTBIZ', () => {
 it('un directeur sportif ne peut pas approuver une prime', () => { expect(nextBonusStatus('À approuver','approve',roles[2])).toBe('À approuver'); });
 it('le président approuve une prime', () => { expect(nextBonusStatus('À approuver','approve',roles[3])).toBe('Approuvée'); });
 it('le panier refuse plus que le stock', () => { expect(() => addCartItem([], initialData.products, 'home', 'M', 46)).toThrow(); });
 it('la commande décrémente le stock et vide le panier', () => { const next = checkoutData({ ...initialData, cart: [{ product: 'home', size: 'M', quantity: 2 }] }); expect(next.products.find(p=>p.id==='home')?.stock).toBe(43); expect(next.cart).toHaveLength(0); expect(next.orders[0]?.total).toBe(30000); });
 it('solde = recettes − dépenses', () => { expect(financialTotals(initialData.transactions).balance).toBe(28400000-14600000); });
});
