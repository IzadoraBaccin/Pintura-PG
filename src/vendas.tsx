import Head from './components/Head';
export default function Sale({ notify }: {notify: (text: string) => void}) {
 return <><Head eyebrow="Comercial" title="Nova venda"/><section className="panel"><h2>Nenhuma venda registrada</h2><p>O cadastro de vendas ainda está em desenvolvimento.</p><button type="button" onClick={()=>notify('Você pode cadastrar obras pelo menu Nova obra.')}>Como cadastrar uma obra</button></section></>;
}
