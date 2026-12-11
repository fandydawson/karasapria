import {Link} from 'react-router-dom';
import {ShoppingCart,Star} from 'lucide-react';
import Bottle from './Bottle';
import {rupiah} from '../lib/format';
import {useCart} from '../context/CartContext';
import {getProductImage} from '../lib/productImages';

export default function ProductCard({product}) {
  const {add}=useCart();
  const image=getProductImage(product);
  return <article className="product-card">
    <Link to={`/produk/${product.slug}`} className="product-visual" aria-label={`Lihat ${product.name}`}>
      <span className="product-tag">{product.badge||'SIGNATURE'}</span>
      {image ? <img className="product-photo" src={image} alt={`Parfum ${product.name}`} loading="lazy"/> : <Bottle tone={product.tone||'amber'}/>}
    </Link>
    <div className="product-info">
      <div className="product-category">{product.category?.name||'EAU DE PARFUM'}</div>
      <Link to={`/produk/${product.slug}`} className="product-name">{product.name}</Link>
      <div className="rating"><Star size={13} fill="currentColor"/> 4.9 <span>({product.reviewCount||24} ulasan)</span></div>
      <div className="product-bottom"><b>{rupiah(product.price)}</b>
        <button className="add-icon" aria-label={`Tambah ${product.name} ke keranjang`} disabled={product.stock<=0} onClick={()=>add(product)}><ShoppingCart size={17}/></button>
      </div>
      {product.stock<=0&&<small className="stock-note">Stok habis</small>}
    </div>
  </article>;
}
