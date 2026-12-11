import {createContext,useContext,useEffect,useMemo,useState} from 'react';
const CartContext=createContext(null);
export function CartProvider({children}){
  const [items,setItems]=useState(()=>{try{return JSON.parse(localStorage.getItem('kp_cart')||'[]')}catch{return []}});
  useEffect(()=>localStorage.setItem('kp_cart',JSON.stringify(items)),[items]);
  const add=(product,volume='100ml')=>setItems(old=>{const key=`${product.id}-${volume}`;const found=old.find(x=>x.key===key);const current=found?.quantity||0;const next=Math.min(current+1,Number(product.stock)||0);if(next<=0)return old;return found?old.map(x=>x.key===key?{...x,quantity:next}:x):[...old,{key,product,volume,quantity:next}]});
  const update=(key,quantity)=>setItems(old=>{const item=old.find(x=>x.key===key);if(!item)return old;const safe=Math.min(Math.max(0,Number(quantity)||0),Number(item.product.stock)||0);return safe<1?old.filter(x=>x.key!==key):old.map(x=>x.key===key?{...x,quantity:safe}:x)});
  const remove=key=>setItems(old=>old.filter(x=>x.key!==key));const clear=()=>setItems([]);
  const count=items.reduce((sum,item)=>sum+item.quantity,0);const subtotal=items.reduce((sum,item)=>sum+item.product.price*item.quantity,0);
  const value=useMemo(()=>({items,add,update,remove,clear,count,subtotal}),[items,count,subtotal]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
export const useCart=()=>useContext(CartContext);
