(function(){
var msgs={ar:'\u0647\u0630\u0647 \u0646\u0633\u062e\u0629 \u0639\u0631\u0636 \u0644\u0644\u0645\u0631\u0627\u062c\u0639\u0629 \u2014 \u0644\u0627 \u064a\u062a\u0645 \u0625\u0631\u0633\u0627\u0644 \u0623\u0648 \u062d\u0641\u0638 \u0623\u064a \u0628\u064a\u0627\u0646\u0627\u062a.',en:'This is a review preview \u2014 nothing is sent or saved.'};
function show(form){
  if(!form)return;
  var lang=(document.documentElement.getAttribute('lang')||'en').slice(0,2);
  var n=form.querySelector('.preview-note');
  if(!n){n=document.createElement('p');n.className='preview-note';n.setAttribute('role','status');form.appendChild(n);}
  n.textContent=msgs[lang]||msgs.en;
}
document.addEventListener('click',function(e){
  var b=e.target&&e.target.closest?e.target.closest('button,input[type=button],input[type=submit]'):null;
  if(b&&b.closest('form')){e.preventDefault();show(b.closest('form'));}
},true);
document.addEventListener('submit',function(e){e.preventDefault();show(e.target);},true);
})();
