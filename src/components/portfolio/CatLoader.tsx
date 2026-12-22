import './cat-loader.css';

export function CatLoader({label,compact=false,ready=false}:{label:string;compact?:boolean;ready?:boolean}){
  return <span role="status" className="cat-loader" data-compact={compact}>
    <span className="splash-orbit">
      <picture>
        <source media="(prefers-reduced-motion: reduce)" srcSet="/assets/desktop/loading-cat-still.webp"/>
        <img src="/assets/desktop/loading-cat.webp" width="112" height="184" fetchPriority="high" alt=""/>
      </picture>
    </span>
    <span className="splash-title">{label}{!ready&&<span className="loading-dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span>}</span>
  </span>;
}
