export const roles = ['Administrateur du club', 'Responsable financier', 'Directeur sportif', 'Président du club', 'Sponsor / Entreprise', 'Supporter / Client', 'Fournisseur'] as const;
export type Role = typeof roles[number];
export type Club = { id: string; name: string; city: string; region: string; description: string; alias: string; founded: string; competition: string; stadium: string };
const names = ['Aigle Royal de la Menoua', 'APEJES Academy', 'AS Fortuna Mfou', 'Canon Yaoundé', 'Colombe du Dja et Lobo', 'Coton Sport de Garoua', 'Dynamo de Douala', 'Gazelle de Garoua', 'Jeunes Fauves', 'Panthère du Ndé', 'PWD de Bamenda', 'Stade Renard de Melong', 'Unisport de Bafang', 'Victoria United FC'];
export const initialClubs: Club[] = names.map((name, i) => ({ id: i === 10 ? 'pwd' : `club-${i + 1}`, name, city: i === 10 ? 'Bamenda' : 'À confirmer', region: i === 10 ? 'Nord-Ouest' : 'À confirmer', description: i === 10 ? 'Bamenda au cœur. Connecté au-delà des frontières. Un club historique et une communauté qui dépasse les frontières du Cameroun.' : 'Profil de démonstration. Informations officielles à compléter et à vérifier auprès du club.', alias: ({0:'Aigle Royal du Moungo — à confirmer',4:'Colombe Sportive — à confirmer',7:'Gazelle FA — à confirmer',8:'Fauve Azur Elite — à confirmer'} as Record<number,string>)[i] || '', founded: i === 10 ? '1962' : '', competition: 'À confirmer', stadium: 'À compléter' }));
export const audienceSeed = [
  { key:'fans', label:'Communauté de supporters estimée', value:550000, suffix:'+', detail:'Estimation du club · non auditée indépendamment' },
  { key:'shirts', label:'Maillots vendus', value:45000, suffix:'+', detail:'Saison 2025/2026 · indicateur historique' },
  { key:'social', label:'Abonnés Facebook & Instagram', value:100000, suffix:'+', detail:'Pages officielles et groupes de supporters participants' },
  { key:'whatsapp', label:'Membres WhatsApp', value:15000, suffix:'+', detail:'25 groupes et chaînes de supporters' },
  { key:'attendance', label:'Fréquentation cumulée des matchs', value:300000, suffix:'+', detail:'Fréquentation cumulée, pas des visiteurs uniques' },
  { key:'views', label:'Audience en ligne, hors ligne, TV & streaming', value:550000, suffix:'+', detail:'Audience / vues communiquées dans la présentation' },
  { key:'abroad', label:'Supporters à l’étranger', value:86000, suffix:'', detail:'Communautés aux États-Unis et en Europe' },
];
export const achievements = ['Champion Elite One · 2019–2020', 'Vainqueur de la Coupe du Cameroun · 2021', 'Ligue des champions CAF · 2020–2021', 'Coupe de la Confédération CAF · 2022–2023'];
export type Transaction = { id:string; label:string; category:string; amount:number; type:'income'|'expense'; date:string };
export type Player = { id:string; name:string; position:string; number:number; status:string };
export type Product = { id:string; name:string; club:string; category:string; price:number; stock:number; sizes:string[] };
export type Opportunity = { id:string; name:string; category:string; available:boolean; scope:string; budget:string };
export type Proposal = { id:string; company:string; objective:string; package:string; duration:string; budget:string; activation:string; contact:string; status:string };
export type Bonus = { id:string; match:string; amount:number; count:number; status:'À approuver'|'Approuvée'|'Refusée'|'Payée' };
export type Notification = { id:string; title:string; detail:string; category:string; read:boolean };
export type Order = { id:string; total:number; date:string; status:string };
export type LocalData = { clubs:Club[]; transactions:Transaction[]; players:Player[]; products:Product[]; opportunities:Opportunity[]; proposals:Proposal[]; bonuses:Bonus[]; audience:typeof audienceSeed; cart:{product:string; size:string; quantity:number}[]; orders:Order[]; notifications:Notification[]; requests:{id:string; supplier:string; description:string; status:string}[]; announcements:{id:string; title:string; type:string; description:string}[]; budget:number; preferences:{ name:string; email:string; notifications:boolean; language:string } };
export const initialData: LocalData = {
  clubs:initialClubs,
  transactions:[
    {id:'t1',label:'Recettes billetterie — match à domicile',category:'Billetterie',amount:3200000,type:'income',date:'2026-11-15'},
    {id:'t2',label:'Ventes boutique du club',category:'Merchandise',amount:4800000,type:'income',date:'2026-11-12'},
    {id:'t3',label:'Contribution commerciale illustrative',category:'Sponsoring',amount:18000000,type:'income',date:'2026-11-05'},
    {id:'t4',label:'Cotisations et dons',category:'Cotisations',amount:2400000,type:'income',date:'2026-11-02'},
    {id:'t5',label:'Salaires — novembre',category:'Salaires',amount:8500000,type:'expense',date:'2026-11-10'},
    {id:'t6',label:'Déplacement de l’équipe',category:'Transport',amount:1800000,type:'expense',date:'2026-11-14'},
    {id:'t7',label:'Équipement et matériel',category:'Équipement',amount:2400000,type:'expense',date:'2026-11-08'},
    {id:'t8',label:'Hébergement et soins',category:'Hébergement',amount:1900000,type:'expense',date:'2026-11-15'}
  ],
  players:Array.from({length:24},(_,i)=>({id:`p${i}`,name:`Joueur démo ${String(i+1).padStart(2,'0')}`,position:['Gardien','Défenseur','Milieu','Attaquant'][i%4] || 'Milieu',number:i+1,status:i===7?'Blessé':'Disponible'})),
  products:[{id:'home',name:'Maillot domicile — édition démo',club:'pwd',category:'Maillots',price:15000,stock:45,sizes:['S','M','L','XL']},{id:'away',name:'Maillot extérieur — édition démo',club:'pwd',category:'Maillots',price:15000,stock:32,sizes:['S','M','L','XL']},{id:'training',name:'Maillot entraînement',club:'pwd',category:'Entraînement',price:12000,stock:24,sizes:['M','L','XL']},{id:'scarf',name:'Écharpe des supporters',club:'pwd',category:'Accessoires',price:6500,stock:60,sizes:['Unique']}],
  opportunities:[{id:'front',name:'Face avant du maillot',category:'Kit et visibilité',available:true,scope:'Tenue de match · emplacement principal',budget:'Budget à convenir'},{id:'digital',name:'Campagne digitale',category:'Contenu digital',available:true,scope:'Publications et vidéos de marque',budget:'Budget à convenir'},{id:'community',name:'Activation des supporters',category:'Activation des fans',available:true,scope:'Événements et communautés',budget:'Budget à convenir'},{id:'association',name:'Association au club',category:'Association au club',available:true,scope:'Désignation de partenaire à convenir',budget:'Budget à convenir'},{id:'players',name:'Joueurs et communauté',category:'Joueurs et communauté',available:true,scope:'Apparitions et activités convenues',budget:'Budget à convenir'}],
  proposals:[], bonuses:[{id:'b1',match:'Match de démonstration · victoire 2–1',amount:25000,count:18,status:'À approuver'}],audience:audienceSeed,cart:[],orders:[],
  notifications:[{id:'n1',title:'Une prime attend votre validation',detail:'18 joueurs · match de démonstration · 450 000 FCFA',category:'Finance',read:false},{id:'n2',title:'Votre inventaire commercial est disponible',detail:'5 opportunités PWD à explorer et à personnaliser.',category:'Sponsoring',read:false},{id:'n3',title:'Bienvenue dans FOOTBIZ CAM',detail:'Toutes les données et interactions de ce prototype sont locales.',category:'Club',read:false}],
  requests:[],announcements:[{id:'a1',title:'Rencontre amicale à organiser',type:'Match amical',description:'Annonce illustrative · dates et conditions à convenir.'},{id:'a2',title:'Échange de bonnes pratiques commerciales',type:'Collaboration',description:'Rencontre entre dirigeants de clubs · opportunité de démonstration.'}],budget:40000000,
  preferences:{name:'Alex M.',email:'',notifications:true,language:'Français'}
};
export const money = (value:number) => `${new Intl.NumberFormat('fr-FR').format(value)} FCFA`;
export const financialTotals = (items:Transaction[]) => { const income=items.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0); const expense=items.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0); return {income,expense,balance:income-expense}; };
export const bonusTotal = (amount:number, count:number) => amount*count;
export const privateRoles:readonly Role[] = roles.slice(0,4);
export const canFinance = (role:Role) => role===roles[0]||role===roles[1]||role===roles[3];
export function cartTotal(cart:LocalData['cart'],products:Product[]) { return cart.reduce((total,item)=>total+(products.find(p=>p.id===item.product)?.price || 0)*item.quantity,0); }
export const uid = () => crypto.randomUUID();