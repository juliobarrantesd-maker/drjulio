/* Botón «📖 Instrucciones»: todas las instrucciones de una app van aquí, ordenadas, y no sueltas en la pantalla.
   Uso:
     <template id="instrucciones">
       <p class="ins-intro">Para qué sirve, en una frase.</p>
       <h3>Primer tema</h3>
       <ol><li>Paso uno.</li><li>Paso dos.</li></ol>
       <h3>Otro tema</h3>
       <ul><li>Un consejo.</li></ul>
       <p class="ins-nota">Algo importante.</p>
     </template>
     <script src="../shared/instrucciones.js" data-en="#selector"></script>
   - data-en: dónde va el botón (se agrega al final de ese elemento). Si no hay, va flotando arriba a la derecha.
             data-en="ninguno": la app pone su propio botón, que llama a abrirInstrucciones().
   - data-clase: clase del botón, para que se vea como los demás botones de la app (opcional).
   También se puede abrir desde la app con  abrirInstrucciones().  */
(function(){
  var me=document.currentScript||{getAttribute:function(){return null}};
  var donde=me.getAttribute('data-en')||'', clase=me.getAttribute('data-clase')||'';

  var css='\
.ins-btn{display:inline-flex;align-items:center;gap:6px;padding:9px 14px;min-height:40px;border-radius:12px;border:1.5px solid currentColor;background:transparent;color:inherit;font:700 15px -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;cursor:pointer;white-space:nowrap}\
.ins-btn.flota{position:fixed;top:calc(10px + env(safe-area-inset-top,0px));right:10px;z-index:2147483000;background:#fff;color:#1d2b2f;border-color:#d8d2c4;box-shadow:0 4px 14px rgba(0,0,0,.15)}\
.ins-fondo{position:fixed;inset:0;z-index:2147483600;background:rgba(10,20,24,.55);display:flex;align-items:flex-end;justify-content:center;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}\
@media(min-width:700px){.ins-fondo{align-items:center}}\
.ins-hoja{background:#fffdf8;color:#1d2b2f;width:100%;max-width:640px;max-height:92vh;max-height:92dvh;display:flex;flex-direction:column;border-radius:22px 22px 0 0;box-shadow:0 -10px 40px rgba(0,0,0,.3);font:17px/1.5 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;text-align:left}\
@media(min-width:700px){.ins-hoja{border-radius:22px}}\
.ins-cab{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px 18px 12px;border-bottom:1px solid #ece6d8}\
.ins-cab h2{margin:0;font:800 21px/1.2 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;font-style:normal;letter-spacing:0;color:#1d2b2f;text-transform:none}\
.ins-x{border:0;background:#efe9dc;color:#1d2b2f;width:40px;height:40px;border-radius:50%;font-size:20px;line-height:1;cursor:pointer;flex:none}\
.ins-cuerpo{overflow:auto;-webkit-overflow-scrolling:touch;padding:6px 20px calc(24px + env(safe-area-inset-bottom,0px))}\
.ins-cuerpo h3{margin:22px 0 10px;font:800 17px/1.3 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;font-style:normal;letter-spacing:0;text-transform:none;color:#0f6b6b;display:flex;align-items:center;gap:8px}\
.ins-cuerpo h3::after{content:"";flex:1;height:1px;background:#e3ddcf}\
.ins-cuerpo p{margin:8px 0}\
.ins-cuerpo .ins-intro{margin:14px 0 4px;font-size:17px;color:#4a5a5e}\
.ins-cuerpo .ins-nota{background:#fff4d6;border-left:4px solid #f0b429;border-radius:10px;padding:10px 12px;margin:12px 0;font-size:16px}\
.ins-cuerpo ol{list-style:none;counter-reset:p;margin:6px 0;padding:0}\
.ins-cuerpo ol>li{counter-increment:p;position:relative;padding:2px 0 10px 42px;min-height:30px}\
.ins-cuerpo ol>li::before{content:counter(p);position:absolute;left:0;top:0;width:30px;height:30px;border-radius:50%;background:#0f6b6b;color:#fff;font-weight:800;font-size:15px;display:flex;align-items:center;justify-content:center}\
.ins-cuerpo ul{list-style:none;margin:6px 0;padding:0}\
.ins-cuerpo ul>li{position:relative;padding:2px 0 8px 22px}\
.ins-cuerpo ul>li::before{content:"";position:absolute;left:4px;top:.62em;width:8px;height:8px;border-radius:50%;background:#e8743b}\
.ins-cuerpo b{color:#10262b}\
.ins-cuerpo kbd{display:inline-block;min-width:1.6em;padding:1px 7px;border:1px solid #cfc8b8;border-bottom-width:3px;border-radius:7px;background:#fff;font:700 14px -apple-system,BlinkMacSystemFont,sans-serif;text-align:center}\
.ins-cuerpo .ins-tabla{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;align-items:center;margin:6px 0}\
.ins-cuerpo button{font:inherit}\
';

  function estilo(){if(document.getElementById('ins-css'))return;var s=document.createElement('style');s.id='ins-css';s.textContent=css;document.head.appendChild(s)}

  var abierto=null;
  function cerrar(){if(abierto){abierto.remove();abierto=null;window.removeEventListener('keydown',tecla,true)}}
  /* con la hoja abierta, las teclas no llegan a la app (así Esc no quita la proyección, por ejemplo) */
  function tecla(e){if(e.key==='Tab')return;e.stopPropagation();if(e.key==='Escape'){e.preventDefault();cerrar()}}
  function abrir(){
    var t=document.getElementById('instrucciones');if(!t)return;
    estilo();cerrar();
    var f=document.createElement('div');f.className='ins-fondo';
    f.innerHTML='<div class="ins-hoja" role="dialog" aria-modal="true" aria-labelledby="ins-tit"><div class="ins-cab"><h2 id="ins-tit">📖 Instrucciones</h2><button class="ins-x" type="button" aria-label="Cerrar">✕</button></div><div class="ins-cuerpo"></div></div>';
    f.querySelector('.ins-cuerpo').appendChild(t.content.cloneNode(true));
    f.addEventListener('click',function(e){if(e.target===f||e.target.closest('.ins-x'))cerrar()});
    document.body.appendChild(f);abierto=f;window.addEventListener('keydown',tecla,true);
    f.querySelector('.ins-x').focus();
  }
  window.abrirInstrucciones=abrir;
  window.cerrarInstrucciones=cerrar;

  function poner(){
    if(donde==='ninguno'||!document.getElementById('instrucciones')||document.getElementById('btnInstrucciones'))return;
    estilo();
    var b=document.createElement('button');b.type='button';b.id='btnInstrucciones';
    b.className=clase||'ins-btn';b.textContent='📖 Instrucciones';b.onclick=abrir;b.style.flex='none';
    var c=donde&&document.querySelector(donde);
    if(c)c.appendChild(b);else{b.className='ins-btn flota';document.body.appendChild(b)}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',poner);else poner();
})();
