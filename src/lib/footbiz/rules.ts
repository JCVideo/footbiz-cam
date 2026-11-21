import { canFinance, roles, type Role, type Bonus, type LocalData, type Product } from './data';
export const canApproveBonus = (role: Role) => role === roles[0] || role === roles[3];
export function nextBonusStatus(status: Bonus['status'], action: 'approve'|'reject'|'pay', role: Role): Bonus['status'] {
 if (status === 'À approuver' && canApproveBonus(role)) {
  if (action === 'approve') return 'Approuvée';
  if (action === 'reject') return 'Refusée';
 }
 if (status === 'Approuvée' && action === 'pay' && canFinance(role)) return 'Payée';
 return status;
}
export function addCartItem(cart: LocalData['cart'], products: Product[], product: string, size: string, quantity: number) {
 const item = products.find(p => p.id === product);
 if (!item || !item.sizes.includes(size) || !Number.isInteger(quantity) || quantity < 1) throw new Error('Sélection invalide.');
 const reserved = cart.filter(i => i.product === product).reduce((s,i) => s+i.quantity,0);
 if (reserved+quantity > item.stock) throw new Error('Stock insuffisant.');
 const exists = cart.some(i => i.product === product && i.size === size);
 return exists ? cart.map(i => i.product === product && i.size === size ? {...i,quantity:i.quantity+quantity}:i) : [...cart,{product,size,quantity}];
}
export function checkoutData(data: LocalData): LocalData {
 if (!data.cart.length) throw new Error('Le panier est vide.');
 for (const item of data.cart) {
  const product = data.products.find(p => p.id === item.product);
  const quantity = data.cart.filter(i => i.product === item.product).reduce((s,i)=>s+i.quantity,0);
  if (!product || !product.sizes.includes(item.size) || quantity > product.stock) throw new Error('Stock ou taille indisponible.');
 }
 const total = data.cart.reduce((s,i)=>s+(data.products.find(p=>p.id===i.product)?.price||0)*i.quantity,0);
 return {...data,products:data.products.map(p=>({...p,stock:p.stock-data.cart.filter(i=>i.product===p.id).reduce((s,i)=>s+i.quantity,0)})),orders:[{id:crypto.randomUUID(),total,date:new Date().toISOString(),status:'Commande simulée'},...data.orders],cart:[]};
}