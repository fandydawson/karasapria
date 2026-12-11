import {Link,NavLink,useNavigate} from 'react-router-dom';
import {ShoppingBag,UserRound,Menu,X,PackageCheck} from 'lucide-react';
import {useCart} from '../context/CartContext';
import {useAuth} from '../context/AuthContext';
import {useState} from 'react';
function Brand(){return <span className="brand-word"><span>karasa</span><em>pria</em></span>}
export default function Header(){
 const {count}=useCart();const {user,logout}=useAuth();const [open,setOpen]=useState(false);const nav=useNavigate();
 return <header className="site-header"><div className="header-inner">
  <Link to="/" className="brand" aria-label="Karasapria"><Brand/></Link>
  <button className="mobile-menu" onClick={()=>setOpen(!open)} aria-label="Menu">{open?<X/>:<Menu/>}</button>
  <nav className={open?'nav-links show':'nav-links'} onClick={()=>setOpen(false)}><NavLink to="/">Beranda</NavLink><NavLink to="/produk">Produk</NavLink><NavLink to="/tentang">Tentang</NavLink><NavLink to="/kontak">Kontak</NavLink></nav>
  <div className="header-actions">{user?.role==='ADMIN'&&<Link to="/admin" className="orders-link"><PackageCheck size={17}/><span>Admin</span></Link>}{user&&user.role!=='ADMIN'&&<Link to="/riwayat-pesanan" className="orders-link"><PackageCheck size={17}/><span>Pesanan</span></Link>}<Link to="/keranjang" className="icon-link" aria-label="Keranjang"><ShoppingBag size={20}/><b>{count}</b></Link>{user?<button className="text-button" onClick={()=>{logout();nav('/')}}>Keluar</button>:<Link className="login-link" to="/login"><UserRound size={17}/> Masuk</Link>}</div>
 </div></header>;
}
