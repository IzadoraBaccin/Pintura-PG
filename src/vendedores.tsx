import Head from './components/Head';
import type { Seller } from './services/api';
export default function Sellers({sellers}: {sellers: Seller[]}) {
 return <><Head eyebrow="Equipe comercial" title="Vendedores"/><section className="panel"><h2>Vendedores cadastrados</h2><p>{sellers.length} vendedores</p>{sellers.map(seller=><div className="seller-row" key={seller.id}><b>{seller.name}</b></div>)}{!sellers.length && <p>Nenhum vendedor cadastrado.</p>}</section></>;
}
