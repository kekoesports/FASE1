"use client";
export default function ErrorPage({retry,error}:{retry:()=>void;error:Error & {digest?:string}}){
  return <main className="landing-wrap"><h1 className="display-title">No se ha podido cargar la página</h1>
    <p>Vuelve a intentarlo en unos instantes.</p>{error.digest&&<small>Referencia: {error.digest}</small>}
    <p><button className="cta" onClick={()=>retry()}>Volver a intentar</button></p></main>;
}
