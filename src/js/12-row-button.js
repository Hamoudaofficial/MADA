
document.addEventListener("keydown",e=>{const r=e.target;if(r&&r.matches&&r.matches('.row[role="button"][data-user],.sp-h[role="button"][data-user]')&&(e.key==="Enter"||e.key===" ")){e.preventDefault();r.click()}});
